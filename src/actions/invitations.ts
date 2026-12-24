"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { loadAuthorizedTransaction } from "@/lib/access";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { INVITATION_TTL_MS } from "@/lib/constants";
import { sendInvitationEmail } from "@/lib/email/invitation";

export interface AcceptResult {
  success: boolean;
  error?: string;
  transactionId?: string;
}

export async function acceptInvitation(token: string): Promise<AcceptResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Debes iniciar sesión para aceptar la invitación." };

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const invitation = await prisma.transactionInvitation.findUnique({
    where: { tokenHash },
    include: { transaction: { include: { property: true } } },
  });

  if (!invitation) return { success: false, error: "Invitación no encontrada." };
  if (invitation.status !== "PENDING") return { success: false, error: "Esta invitación ya no está disponible." };
  if (invitation.expiresAt < new Date()) {
    await prisma.transactionInvitation.update({ where: { id: invitation.id }, data: { status: "EXPIRED" } });
    return { success: false, error: "Esta invitación ha expirado." };
  }
  if (invitation.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return { success: false, error: "Esta invitación fue enviada a otro correo electrónico." };
  }

  const { transaction } = invitation;
  if (transaction.status === "CANCELLED" || transaction.status === "CLOSED") {
    return { success: false, error: "Esta transacción ya no está activa." };
  }

  const claimed = await prisma.$transaction(async (tx) => {
    // Claim the invitation first so it can only ever be used once.
    const { count } = await tx.transactionInvitation.updateMany({
      where: { id: invitation.id, tokenHash, status: "PENDING" },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
    if (count === 0) return false;

    const updateData =
      invitation.role === "BUYER"
        ? { buyerId: session.user.id }
        : { sellerId: session.user.id };

    await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        ...updateData,
        ...(transaction.status === "COUNTERPARTY_PENDING" ? { status: "INFORMATION_PENDING" as const } : {}),
      },
    });

    if (invitation.role === "SELLER") {
      await tx.property.update({
        where: { id: transaction.propertyId },
        data: { ownerUserId: session.user.id },
      });
    }

    return true;
  });
  if (!claimed) return { success: false, error: "Esta invitación ya no está disponible." };

  const inviterId = invitation.role === "BUYER" ? transaction.sellerId : transaction.buyerId;

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "INVITATION_ACCEPTED",
    metadata: { role: invitation.role },
  });

  await notifyUser({
    userId: inviterId,
    transactionId: transaction.id,
    title: "Invitación aceptada",
    message: `${session.user.name} aceptó tu invitación a la transacción ${transaction.reference}.`,
  });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true, transactionId: transaction.id };
}

export interface InvitationLinkResult {
  success: boolean;
  error?: string;
  path?: string;
  emailed?: boolean;
  expiresAt?: Date;
}

/**
 * Issues a fresh single-use link for the inviter to share. Only the token's hash is stored,
 * so an existing link can never be shown again: it is replaced, and its expiry renewed.
 */
export async function createInvitationLink(transactionId: string): Promise<InvitationLinkResult> {
  const { session, transaction } = await loadAuthorizedTransaction(transactionId);

  const invitation = transaction.invitations[0];
  if (!invitation || invitation.status === "ACCEPTED" || ["CANCELLED", "CLOSED"].includes(transaction.status)) {
    return { success: false, error: "Esta transacción no tiene una invitación pendiente." };
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
  const { count } = await prisma.transactionInvitation.updateMany({
    where: { id: invitation.id, status: { not: "ACCEPTED" } },
    data: { tokenHash: crypto.createHash("sha256").update(token).digest("hex"), status: "PENDING", expiresAt },
  });
  if (count === 0) return { success: false, error: "La invitación ya fue aceptada." };

  await logAuditEvent({ actorId: session.user.id, transactionId, action: "INVITATION_LINK_CREATED" });
  // The previous link just stopped working, so the invitee needs the new one by email too.
  const emailed = await sendInvitationEmail({
    inviterId: session.user.id,
    inviterName: session.user.name,
    to: invitation.email,
    role: invitation.role,
    reference: transaction.reference,
    token,
  });
  return { success: true, path: `/invitaciones/${token}`, expiresAt, emailed };
}

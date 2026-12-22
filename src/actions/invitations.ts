"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAuditEvent, notifyUser } from "@/lib/audit";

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

  await prisma.$transaction(async (tx) => {
    const updateData =
      invitation.role === "BUYER"
        ? { buyerId: session.user.id }
        : { sellerId: session.user.id };

    await tx.transaction.update({
      where: { id: transaction.id },
      data: { ...updateData, status: "INFORMATION_PENDING" },
    });

    if (invitation.role === "SELLER") {
      await tx.property.update({
        where: { id: transaction.propertyId },
        data: { ownerUserId: session.user.id },
      });
    }

    await tx.transactionInvitation.update({
      where: { id: invitation.id },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
  });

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

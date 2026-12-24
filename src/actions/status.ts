"use server";

import { revalidatePath } from "next/cache";
import { loadAuthorizedTransaction, requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { canTransition, CANCELABLE_STATUSES } from "@/lib/state-machine";
import { isEscrowPending } from "@/lib/escrow";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import type { TransactionStatus } from "@prisma/client";

export interface StatusActionResult {
  success: boolean;
  error?: string;
}

export async function advanceTransactionStatus(
  _prev: StatusActionResult | undefined,
  formData: FormData,
): Promise<StatusActionResult> {
  const transactionId = formData.get("transactionId") as string;
  const toStatus = formData.get("toStatus") as TransactionStatus;
  const note = (formData.get("note") as string) || "";

  const { session, transaction, actors } = await loadAuthorizedTransaction(transactionId);

  if (isEscrowPending(transaction.escrow)) {
    return { success: false, error: "Esta transacción avanza con los hitos del escrow." };
  }
  const result = canTransition(transaction.status, toStatus, actors);
  if (!result.allowed) {
    return { success: false, error: result.reason ?? "Transición no permitida." };
  }

  await prisma.transaction.update({
    where: { id: transaction.id },
    data: {
      status: toStatus,
      // Somebody must always answer for the signed deed: default to whoever registers it.
      ...(toStatus === "DEED_SIGNED" && !transaction.representativeId ? { representativeId: session.user.id } : {}),
    },
  });

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "STATUS_TRANSITION",
    metadata: { from: transaction.status, to: toStatus, note, requiresEvidence: !!result.rule?.requiresEvidence },
  });

  const otherPartyId = session.user.id === transaction.buyerId ? transaction.sellerId : transaction.buyerId;
  await notifyUser({
    userId: otherPartyId,
    transactionId: transaction.id,
    title: "Cambio de estado",
    message: `La transacción ${transaction.reference} avanzó a: ${result.rule?.label ?? toStatus}.`,
  });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function cancelTransaction(transactionId: string, reason: string) {
  const { session, transaction } = await loadAuthorizedTransaction(transactionId);
  if (!CANCELABLE_STATUSES.includes(transaction.status)) {
    throw new Error("Esta transacción ya no puede cancelarse en su etapa actual.");
  }

  await prisma.transaction.update({ where: { id: transactionId }, data: { status: "CANCELLED", cancellationReason: "MANUAL" } });
  await logAuditEvent({ actorId: session.user.id, transactionId, action: "TRANSACTION_CANCELLED", metadata: { reason } });

  const otherPartyId = session.user.id === transaction.buyerId ? transaction.sellerId : transaction.buyerId;
  await notifyUser({
    userId: otherPartyId,
    transactionId,
    title: "Transacción cancelada",
    message: `La transacción ${transaction.reference} fue cancelada. Motivo: ${reason || "sin especificar"}.`,
  });

  revalidatePath(`/dashboard/transacciones/${transactionId}`);
}

export async function adminCloseTransaction(transactionId: string) {
  await requireAdmin();
  const transaction = await prisma.transaction.findUniqueOrThrow({ where: { id: transactionId } });
  if (transaction.status !== "REGISTERED") {
    throw new Error("Solo se puede cerrar una transacción ya inscrita.");
  }
  await prisma.transaction.update({ where: { id: transactionId }, data: { status: "CLOSED" } });
  await logAuditEvent({ transactionId, action: "TRANSACTION_CLOSED" });
  revalidatePath(`/dashboard/transacciones/${transactionId}`);
  revalidatePath("/admin/transacciones");
}

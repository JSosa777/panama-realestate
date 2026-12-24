"use server";

import { revalidatePath } from "next/cache";
import { requireSession, loadAuthorizedTransaction } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { storeUpload } from "@/lib/uploads";
import { isEscrowPending } from "@/lib/escrow";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { confirmDepositSchema } from "@/lib/validations/transaction";

const ESCROW_DEPOSIT_ERROR = "En esta transacción el abono se entrega al agente fiduciario (ver Escrow).";

export interface DepositActionResult {
  success: boolean;
  error?: string;
}

export async function reportDeposit(
  _prev: DepositActionResult | undefined,
  formData: FormData,
): Promise<DepositActionResult> {
  const transactionId = formData.get("transactionId") as string;
  const amount = Number(formData.get("amount"));
  const file = formData.get("file") as File | null;

  if (!transactionId || !amount || amount <= 0) return { success: false, error: "Datos inválidos." };

  const { session, transaction, isBuyer, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isAdmin) return { success: false, error: "Solo el comprador puede reportar el abono." };
  if (transaction.escrow) return { success: false, error: ESCROW_DEPOSIT_ERROR };

  let evidenceKey: string | undefined;
  if (file && file.size > 0) {
    const upload = await storeUpload(`transactions/${transaction.id}/deposits`, file);
    if (upload.error !== undefined) return { success: false, error: upload.error };
    evidenceKey = upload.key;
  }

  await prisma.depositRecord.create({
    data: {
      transactionId: transaction.id,
      amount,
      status: "REPORTADO",
      evidenceKey,
      reportedBy: session.user.id,
      reportedAt: new Date(),
    },
  });

  if (transaction.status === "CONTRACT_SIGNED") {
    await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "DEPOSIT_PENDING" } });
  }

  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "DEPOSIT_REPORTED", metadata: { amount } });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function confirmDeposit(
  _prev: DepositActionResult | undefined,
  formData: FormData,
): Promise<DepositActionResult> {
  const parsed = confirmDepositSchema.safeParse({
    depositId: formData.get("depositId"),
    decision: formData.get("decision"),
    rejectionNote: formData.get("rejectionNote") || "",
  });
  if (!parsed.success) return { success: false, error: "Datos inválidos." };

  const session = await requireSession();
  if (session.user.role !== "ADMIN") return { success: false, error: "Solo un administrador puede confirmar un abono." };

  const existing = await prisma.depositRecord.findUnique({
    where: { id: parsed.data.depositId },
    include: { transaction: { select: { escrow: true } } },
  });
  if (!existing) return { success: false, error: "Abono no encontrado." };
  if (existing.status === "CONFIRMADO" || existing.status === "RECHAZADO") {
    return { success: false, error: "Este abono ya fue revisado." };
  }
  if (parsed.data.decision === "CONFIRMADO" && isEscrowPending(existing.transaction.escrow)) {
    return { success: false, error: ESCROW_DEPOSIT_ERROR };
  }

  const deposit = await prisma.depositRecord.update({
    where: { id: parsed.data.depositId },
    data: {
      status: parsed.data.decision,
      confirmedBy: session.user.id,
      confirmedAt: new Date(),
      rejectionNote: parsed.data.decision === "RECHAZADO" ? parsed.data.rejectionNote || null : null,
    },
    include: { transaction: true },
  });

  // Confirming a late or duplicate deposit must not drag a later-stage transaction backwards.
  if (parsed.data.decision === "CONFIRMADO" && ["CONTRACT_SIGNED", "DEPOSIT_PENDING"].includes(deposit.transaction.status)) {
    await prisma.transaction.update({ where: { id: deposit.transactionId }, data: { status: "DEPOSIT_CONFIRMED" } });
  }

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: deposit.transactionId,
    action: "DEPOSIT_DECISION",
    metadata: { decision: parsed.data.decision },
  });

  const buyerId = deposit.transaction.buyerId;
  await notifyUser({
    userId: buyerId,
    transactionId: deposit.transactionId,
    title: parsed.data.decision === "CONFIRMADO" ? "Abono confirmado" : "Abono rechazado",
    message:
      parsed.data.decision === "CONFIRMADO"
        ? "Un administrador confirmó tu abono como registro administrativo (la plataforma no custodia fondos)."
        : `Tu abono fue rechazado. Motivo: ${parsed.data.rejectionNote || "sin especificar"}.`,
  });

  revalidatePath(`/dashboard/transacciones/${deposit.transactionId}`);
  return { success: true };
}

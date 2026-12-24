import type { CancellationReason, Prisma } from "@prisma/client";
import { notifyUser } from "@/lib/audit";
import { CANCELLATION_REASON_LABELS } from "@/lib/constants";
import { panamaDay, parseDateOnly } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

/** Serializes escrow changes on one transaction, so a milestone and its expiry cannot both win. */
export async function lockTransaction(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT 1 FROM "Transaction" WHERE id = ${id} FOR UPDATE`;
}

/**
 * Cancels transactions whose escrow deadline has passed. There is no background worker:
 * pages call this before reading, so nobody ever sees an expired one as active. A deadline
 * includes its whole day (deadlines are stored as noon UTC of the day).
 */
export async function expireOverdueEscrows(transactionId?: string) {
  const today = parseDateOnly(panamaDay());
  const overdue: Prisma.TransactionWhereInput = {
    status: "DEPOSIT_PENDING",
    escrow: {
      is: {
        kycCompletedAt: null,
        OR: [
          { fundsReceivedAt: null, fundsDueAt: { lt: today } },
          { fundsReceivedAt: { not: null }, kycDueAt: { lt: today } },
        ],
      },
    },
  };

  const candidates = await prisma.transaction.findMany({ where: { id: transactionId, ...overdue }, select: { id: true } });

  for (const { id } of candidates) {
    const expired = await prisma.$transaction(async (tx) => {
      await lockTransaction(tx, id);
      const transaction = await tx.transaction.findFirst({ where: { id, ...overdue }, include: { escrow: true } });
      if (!transaction) return null;

      const reason: CancellationReason = transaction.escrow?.fundsReceivedAt ? "ESCROW_KYC_TIMEOUT" : "ESCROW_FUNDS_TIMEOUT";
      await tx.transaction.update({ where: { id }, data: { status: "CANCELLED", cancellationReason: reason } });
      await tx.auditEvent.create({ data: { transactionId: id, action: "TRANSACTION_AUTO_CANCELLED", metadata: { reason } } });
      return { transaction, reason };
    });
    if (!expired) continue;

    const { transaction, reason } = expired;
    for (const userId of new Set([transaction.buyerId, transaction.sellerId])) {
      await notifyUser({
        userId,
        transactionId: id,
        title: "Transacción cancelada automáticamente",
        message: `Transacción ${transaction.reference}: ${CANCELLATION_REASON_LABELS[reason]}. Termina sin responsabilidad para las partes.`,
      });
    }
  }
}

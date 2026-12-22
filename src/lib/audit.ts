import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function logAuditEvent(params: {
  actorId?: string | null;
  transactionId?: string | null;
  action: string;
  metadata?: Prisma.InputJsonValue;
}) {
  await prisma.auditEvent.create({
    data: {
      actorId: params.actorId ?? null,
      transactionId: params.transactionId ?? null,
      action: params.action,
      metadata: params.metadata,
    },
  });
}

export async function notifyUser(params: {
  userId: string;
  transactionId?: string | null;
  title: string;
  message: string;
}) {
  await prisma.notification.create({
    data: {
      userId: params.userId,
      transactionId: params.transactionId ?? null,
      title: params.title,
      message: params.message,
    },
  });
}

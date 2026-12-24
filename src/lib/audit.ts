import { after } from "next/server";
import { appUrl } from "@/lib/app-url";
import { sendEmailSafe } from "@/lib/email";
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

/** Records an in-app notification and emails it once the response has been sent. */
export async function notifyUser(params: {
  userId: string;
  transactionId?: string | null;
  title: string;
  message: string;
}) {
  const { user } = await prisma.notification.create({
    data: {
      userId: params.userId,
      transactionId: params.transactionId ?? null,
      title: params.title,
      message: params.message,
    },
    select: { user: { select: { email: true, name: true, status: true } } },
  });
  if (user.status !== "ACTIVE") return;

  after(() =>
    sendEmailSafe({
      to: user.email,
      subject: params.title,
      body: `Hola ${user.name},\n\n${params.message}`,
      action: params.transactionId
        ? { label: "Ver transacción", url: appUrl(`/dashboard/transacciones/${params.transactionId}`) }
        : { label: "Ver notificaciones", url: appUrl("/dashboard/notificaciones") },
    }),
  );
}

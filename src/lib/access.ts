import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { actorForRole } from "@/lib/state-machine";
import type { Actor } from "@/lib/state-machine";

export type { Actor };

export async function requireSession() {
  const session = await auth();
  if (!session?.user) redirect("/iniciar-sesion");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") redirect("/dashboard");
  return session;
}

/** Never load full user rows here: this data reaches Client Components, and rows carry passwordHash. */
const PUBLIC_USER = { select: { id: true, name: true, email: true } } as const;

/**
 * Loads a transaction and asserts the current user may view it (buyer, seller, or admin).
 * A counterparty who has not yet accepted their invitation never appears as buyer/seller,
 * so this alone enforces "no document access before acceptance."
 */
export async function loadAuthorizedTransaction(transactionId: string) {
  const session = await requireSession();
  await expireOverdueEscrows(transactionId);

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      property: true,
      buyer: PUBLIC_USER,
      seller: PUBLIC_USER,
      representative: PUBLIC_USER,
      notaryAppointment: true,
      originals: true,
      escrow: true,
      documents: { include: { uploader: PUBLIC_USER, reviewer: PUBLIC_USER }, orderBy: { createdAt: "desc" } },
      contracts: { orderBy: { version: "desc" } },
      tasks: { include: { assignee: PUBLIC_USER }, orderBy: { createdAt: "asc" } },
      deposits: { orderBy: { createdAt: "desc" } },
      invitations: { orderBy: { createdAt: "desc" } },
      auditEvents: { include: { actor: PUBLIC_USER }, orderBy: { createdAt: "desc" }, take: 50 },
    },
  });

  if (!transaction) notFound();

  const isBuyer = transaction.buyerId === session.user.id;
  const isSeller = transaction.sellerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";

  if (!isBuyer && !isSeller && !isAdmin) notFound();

  const actors = actorForRole(session.user.role, isBuyer, isSeller);

  return { session, transaction, isBuyer, isSeller, isAdmin, actors };
}

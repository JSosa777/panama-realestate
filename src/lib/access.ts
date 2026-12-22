import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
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

/**
 * Loads a transaction and asserts the current user may view it (buyer, seller, or admin).
 * A counterparty who has not yet accepted their invitation never appears as buyer/seller,
 * so this alone enforces "no document access before acceptance."
 */
export async function loadAuthorizedTransaction(transactionId: string) {
  const session = await requireSession();

  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: {
      property: true,
      buyer: true,
      seller: true,
      documents: { include: { uploader: true, reviewer: true }, orderBy: { createdAt: "desc" } },
      contracts: { orderBy: { version: "desc" } },
      tasks: { include: { assignee: true }, orderBy: { createdAt: "asc" } },
      deposits: { orderBy: { createdAt: "desc" } },
      invitations: { orderBy: { createdAt: "desc" } },
      auditEvents: { include: { actor: true }, orderBy: { createdAt: "desc" }, take: 50 },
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

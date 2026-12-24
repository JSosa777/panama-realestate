import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { downloadResponse, extensionOf } from "@/lib/uploads";

export async function GET(_req: Request, context: RouteContext<"/api/deposits/[id]">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new Response("No autorizado", { status: 401 });

  const deposit = await prisma.depositRecord.findUnique({
    where: { id },
    include: { transaction: true },
  });
  if (!deposit?.evidenceKey) return new Response("No encontrado", { status: 404 });

  const isParty = deposit.transaction.buyerId === session.user.id || deposit.transaction.sellerId === session.user.id;
  if (!isParty && session.user.role !== "ADMIN") return new Response("No autorizado", { status: 403 });

  const fileName = `comprobante-${deposit.transaction.reference}.${extensionOf(deposit.evidenceKey)}`;
  return downloadResponse(deposit.evidenceKey, fileName);
}

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { downloadResponse, extensionOf } from "@/lib/uploads";

export async function GET(req: Request, context: RouteContext<"/api/escrow/[id]">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new Response("No autorizado", { status: 401 });

  const escrow = await prisma.escrowRecord.findUnique({ where: { id }, include: { transaction: true } });
  const isAdmin = session.user.role === "ADMIN";
  const isParty = [escrow?.transaction.buyerId, escrow?.transaction.sellerId].includes(session.user.id);
  if (!escrow || (!isParty && !isAdmin)) return new Response("No encontrado", { status: 404 });

  const files: Record<string, { key: string | null; name: string }> = {
    agreement: { key: escrow.agreementKey, name: "contrato-escrow" },
    signed: { key: escrow.signedKey, name: "contrato-escrow-firmado" },
    funds: { key: escrow.fundsEvidenceKey, name: "comprobante-fondos" },
  };
  // KYC evidence may hold one party's personal data, so the other party never gets it.
  if (isAdmin) files.kyc = { key: escrow.kycEvidenceKey, name: "evidencia-kyc" };

  const file = files[new URL(req.url).searchParams.get("file") ?? "agreement"];
  if (!file?.key) return new Response("No encontrado", { status: 404 });
  return downloadResponse(file.key, `${file.name}-${escrow.transaction.reference}.${extensionOf(file.key)}`);
}

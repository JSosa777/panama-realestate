import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isPromiseWithheld } from "@/lib/escrow";
import { prisma } from "@/lib/prisma";
import { downloadResponse, extensionOf } from "@/lib/uploads";

export async function GET(req: Request, context: RouteContext<"/api/contracts/[id]">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new NextResponse("No autorizado", { status: 401 });

  const contract = await prisma.contractVersion.findUnique({
    where: { id },
    include: { transaction: { include: { escrow: true } } },
  });
  if (!contract) return new NextResponse("No encontrado", { status: 404 });

  const isParty = contract.transaction.buyerId === session.user.id || contract.transaction.sellerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isParty && !isAdmin) return new NextResponse("No autorizado", { status: 403 });

  const url = new URL(req.url);
  const wantSigned = url.searchParams.get("signed") === "1";
  if (wantSigned && !isAdmin && isPromiseWithheld(contract.transaction.escrow)) {
    return new NextResponse("La promesa firmada se entrega cuando el agente fiduciario reciba los fondos.", { status: 403 });
  }
  const key = wantSigned ? contract.signedStorageKey : contract.storageKey;
  if (!key) return new NextResponse("No encontrado", { status: 404 });

  // The signed copy may be a scan (PDF/image), so its real extension must be kept.
  return downloadResponse(key, `promesa-v${contract.version}${wantSigned ? "-firmada" : ""}.${extensionOf(key)}`);
}

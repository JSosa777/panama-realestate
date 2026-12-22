import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

export async function GET(req: Request, context: RouteContext<"/api/contracts/[id]">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new NextResponse("No autorizado", { status: 401 });

  const contract = await prisma.contractVersion.findUnique({
    where: { id },
    include: { transaction: true },
  });
  if (!contract) return new NextResponse("No encontrado", { status: 404 });

  const isParty = contract.transaction.buyerId === session.user.id || contract.transaction.sellerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isParty && !isAdmin) return new NextResponse("No autorizado", { status: 403 });

  const url = new URL(req.url);
  const wantSigned = url.searchParams.get("signed") === "1";
  const key = wantSigned && contract.signedStorageKey ? contract.signedStorageKey : contract.storageKey;

  const buffer = await storage.getObject(key).catch(() => null);
  if (!buffer) return new NextResponse("Archivo no encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="promesa-v${contract.version}${wantSigned ? "-firmada" : ""}.docx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

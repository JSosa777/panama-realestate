import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

export async function GET(_req: Request, context: RouteContext<"/api/documents/[id]">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new NextResponse("No autorizado", { status: 401 });

  const doc = await prisma.transactionDocument.findUnique({
    where: { id },
    include: { transaction: true },
  });
  if (!doc) return new NextResponse("No encontrado", { status: 404 });

  const isParty = doc.transaction.buyerId === session.user.id || doc.transaction.sellerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isParty && !isAdmin) return new NextResponse("No autorizado", { status: 403 });

  const buffer = await storage.getObject(doc.storageKey).catch(() => null);
  if (!buffer) return new NextResponse("Archivo no encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(doc.fileName)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

import { auth } from "@/lib/auth";
import { requiredOriginals } from "@/lib/closing";
import { DOCUMENT_TYPE_LABELS } from "@/lib/constants";
import { buildCalendarEvent } from "@/lib/ics";
import { prisma } from "@/lib/prisma";

/** Notary appointment as an .ics file, to add it to any calendar app. */
export async function GET(_req: Request, context: RouteContext<"/api/transactions/[id]/cita">) {
  const { id } = await context.params;
  const session = await auth();
  if (!session?.user) return new Response("No autorizado", { status: 401 });

  const transaction = await prisma.transaction.findUnique({ where: { id }, include: { notaryAppointment: true } });
  const isParty = transaction?.buyerId === session.user.id || transaction?.sellerId === session.user.id;
  if (!transaction?.notaryAppointment || (!isParty && session.user.role !== "ADMIN")) {
    return new Response("No encontrado", { status: 404 });
  }

  const { notaryAppointment: appointment } = transaction;
  const originals = requiredOriginals(transaction)
    .map((o) => `- ${DOCUMENT_TYPE_LABELS[o.type]} (${o.party === "SELLER" ? "vendedor" : "comprador"})`)
    .join("\n");

  return new Response(
    buildCalendarEvent({
      uid: appointment.id,
      start: appointment.scheduledAt,
      durationMinutes: 60,
      updatedAt: appointment.updatedAt,
      title: `Firma de escritura ${transaction.reference}`,
      location: `${appointment.notaryName}, ${appointment.address}`,
      description: `${appointment.notes ? `${appointment.notes}\n\n` : ""}Originales que deben llevarse:\n${originals}`,
    }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="cita-${transaction.reference}.ics"`,
        "Cache-Control": "private, no-store",
      },
    },
  );
}

import Link from "next/link";
import { CalendarClock } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SCHEDULING_STATUSES } from "@/lib/closing";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/utils";

/** Agenda of upcoming deed signings. Renders nothing when there are none. */
export async function UpcomingAppointments({ where = {} }: { where?: Prisma.TransactionWhereInput }) {
  const appointments = await prisma.notaryAppointment.findMany({
    where: { scheduledAt: { gte: new Date() }, transaction: { ...where, status: { in: SCHEDULING_STATUSES } } },
    include: { transaction: { select: { id: true, reference: true } } },
    orderBy: { scheduledAt: "asc" },
    take: 10,
  });
  if (appointments.length === 0) return null;

  return (
    <Card>
      <CardHeader><CardTitle>Próximas citas en notaría</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {appointments.map((a) => (
          <Link
            key={a.id}
            href={`/dashboard/transacciones/${a.transaction.id}?tab=cierre`}
            className="flex items-center gap-3 rounded-md border border-border p-3 hover:bg-surface"
          >
            <CalendarClock className="h-5 w-5 flex-shrink-0 text-teal" />
            <div>
              <p className="font-medium text-navy">{formatDateTime(a.scheduledAt)}</p>
              <p className="text-xs text-slate-500">{a.transaction.reference} · {a.notaryName}, {a.address}</p>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

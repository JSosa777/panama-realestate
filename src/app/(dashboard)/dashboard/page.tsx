import Link from "next/link";
import { UpcomingAppointments } from "@/components/transaction/upcoming-appointments";
import { requireSession } from "@/lib/access";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatUSD } from "@/lib/utils";
import { transactionStatusLabel } from "@/lib/constants";
import { stageForStatus } from "@/lib/state-machine";

export default async function DashboardHomePage() {
  const session = await requireSession();
  const userId = session.user.id;
  await expireOverdueEscrows();

  const [myProperties, myTransactions, pendingTasks] = await Promise.all([
    prisma.property.count({ where: { ownerUserId: userId } }),
    prisma.transaction.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      include: { property: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.transactionTask.count({
      where: { assignedTo: userId, status: { in: ["PENDIENTE", "EN_PROGRESO"] } },
    }),
  ]);

  const activeCount = myTransactions.filter((t) => !["CLOSED", "CANCELLED"].includes(t.status)).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-navy">Mi panel</h1>
        <p className="text-sm text-slate-500">Resumen de tu actividad en la plataforma.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">Propiedades mías</p>
          <p className="text-3xl font-bold text-navy mt-1">{myProperties}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">Transacciones activas</p>
          <p className="text-3xl font-bold text-navy mt-1">{activeCount}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-sm text-slate-500">Tareas pendientes</p>
          <p className="text-3xl font-bold text-navy mt-1">{pendingTasks}</p>
        </CardContent></Card>
      </div>

      <UpcomingAppointments where={{ OR: [{ buyerId: userId }, { sellerId: userId }, { representativeId: userId }] }} />

      <Card>
        <CardHeader>
          <CardTitle>Transacciones recientes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {myTransactions.length === 0 && (
            <p className="text-sm text-slate-500">Aún no tienes transacciones. Explora propiedades o inicia una privada.</p>
          )}
          {myTransactions.map((tx) => (
            <Link
              key={tx.id}
              href={`/dashboard/transacciones/${tx.id}`}
              className="flex items-center justify-between rounded-md border border-border p-3 hover:bg-surface"
            >
              <div>
                <p className="font-medium text-navy">{tx.reference}</p>
                <p className="text-xs text-slate-500">{tx.property.address} · Etapa {stageForStatus(tx.status)}/10</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-teal">{formatUSD(tx.purchasePrice.toString())}</p>
                <Badge variant="outline" className="mt-1">{transactionStatusLabel(tx)}</Badge>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

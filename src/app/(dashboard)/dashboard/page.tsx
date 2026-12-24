import Link from "next/link";
import { Building2, FileText, ListTodo, type LucideIcon } from "lucide-react";
import { UpcomingAppointments } from "@/components/transaction/upcoming-appointments";
import { requireSession } from "@/lib/access";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatUSD } from "@/lib/utils";
import { StageBar, TransactionStatusBadge } from "@/components/transaction/stage-progress";

export default async function DashboardHomePage() {
  const session = await requireSession();
  const userId = session.user.id;
  await expireOverdueEscrows();

  const [myProperties, myTransactions, activeCount, pendingTasks] = await Promise.all([
    prisma.property.count({ where: { ownerUserId: userId } }),
    prisma.transaction.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
      include: { property: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    prisma.transaction.count({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }], status: { notIn: ["CLOSED", "CANCELLED"] } },
    }),
    prisma.transactionTask.count({
      where: { assignedTo: userId, status: { in: ["PENDIENTE", "EN_PROGRESO"] } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-navy">Mi panel</h1>
        <p className="text-sm text-slate-500">Resumen de tu actividad en la plataforma.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Building2} label="Propiedades mías" value={myProperties} href="/dashboard/propiedades" />
        <StatCard icon={FileText} label="Transacciones activas" value={activeCount} href="/dashboard/transacciones" />
        <StatCard icon={ListTodo} label="Tareas pendientes" value={pendingTasks} highlight={pendingTasks > 0} />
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
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3 hover:bg-surface"
            >
              <div>
                <p className="font-medium text-navy">{tx.reference}</p>
                <p className="text-xs text-slate-500">{tx.property.address}</p>
                <StageBar status={tx.status} className="mt-2" />
              </div>
              <div className="sm:text-right">
                <p className="font-semibold text-teal">{formatUSD(tx.purchasePrice.toString())}</p>
                <TransactionStatusBadge transaction={tx} className="mt-1" />
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  href,
  highlight,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  href?: string;
  /** Amber instead of teal: something is waiting on the user. */
  highlight?: boolean;
}) {
  const card = (
    <Card className={cn("h-full", href && "transition-shadow hover:shadow-md")}>
      <CardContent className="flex items-center gap-4 p-5">
        <div
          className={cn(
            "flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full",
            highlight ? "bg-amber-light text-amber" : "bg-teal-light text-teal",
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-3xl font-bold text-navy">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

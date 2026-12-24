import Link from "next/link";
import { UpcomingAppointments } from "@/components/transaction/upcoming-appointments";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";

export default async function AdminDashboardPage() {
  await expireOverdueEscrows();
  const [
    propertiesCount,
    activeListingsCount,
    activeTransactionsCount,
    missingDocsCount,
    pendingContractReviews,
    pendingDepositConfirmations,
    closedTransactionsCount,
  ] = await Promise.all([
    prisma.property.count(),
    prisma.listing.count({ where: { visibility: "PUBLICA", status: "PUBLICADA" } }),
    prisma.transaction.count({ where: { status: { notIn: ["CLOSED", "CANCELLED"] } } }),
    prisma.transactionDocument.count({ where: { status: "PENDIENTE" } }),
    prisma.contractVersion.count({ where: { status: "EN_REVISION" } }),
    prisma.depositRecord.count({ where: { status: { in: ["REPORTADO", "EN_REVISION"] } } }),
    prisma.transaction.count({ where: { status: "CLOSED" } }),
  ]);

  const stats = [
    { label: "Propiedades registradas", value: propertiesCount, href: "/admin/transacciones" },
    { label: "Anuncios públicos activos", value: activeListingsCount, href: "/propiedades" },
    { label: "Transacciones activas", value: activeTransactionsCount, href: "/admin/transacciones" },
    { label: "Documentos pendientes", value: missingDocsCount, href: "/admin/transacciones" },
    { label: "Promesas pendientes de revisión", value: pendingContractReviews, href: "/admin/transacciones" },
    { label: "Abonos pendientes de confirmación", value: pendingDepositConfirmations, href: "/admin/transacciones" },
    { label: "Transacciones cerradas", value: closedTransactionsCount, href: "/admin/transacciones" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Panel de administración</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <p className="text-sm text-slate-500">{s.label}</p>
                <p className="text-3xl font-bold text-navy mt-1">{s.value}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <UpcomingAppointments />
    </div>
  );
}

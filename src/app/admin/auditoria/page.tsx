import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { formatDateTime } from "@/lib/utils";

export default async function AdminAuditPage() {
  const events = await prisma.auditEvent.findMany({
    include: { actor: true, transaction: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-navy">Registro de auditoría</h1>
        <p className="text-sm text-slate-500">Eventos inmutables desde la interfaz. Últimos 200 registros.</p>
      </div>
      <div className="rounded-lg border border-border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Transacción</TableHead>
              <TableHead>Metadatos</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs text-slate-400 whitespace-nowrap">{formatDateTime(e.createdAt)}</TableCell>
                <TableCell className="text-sm">{e.actor?.name ?? "Sistema"}</TableCell>
                <TableCell className="text-sm font-mono text-xs">{e.action}</TableCell>
                <TableCell className="text-sm">
                  {e.transaction ? (
                    <Link href={`/dashboard/transacciones/${e.transaction.id}`} className="text-teal hover:underline">
                      {e.transaction.reference}
                    </Link>
                  ) : "—"}
                </TableCell>
                <TableCell className="text-xs text-slate-400 max-w-xs truncate">
                  {e.metadata ? JSON.stringify(e.metadata) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

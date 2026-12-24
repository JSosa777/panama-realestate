import Link from "next/link";
import { requireSession } from "@/lib/access";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { formatUSD } from "@/lib/utils";
import { transactionStatusLabel } from "@/lib/constants";
import { stageForStatus } from "@/lib/state-machine";
import { Plus } from "lucide-react";

export default async function MyTransactionsPage() {
  const session = await requireSession();
  await expireOverdueEscrows();

  const transactions = await prisma.transaction.findMany({
    where: { OR: [{ buyerId: session.user.id }, { sellerId: session.user.id }] },
    include: { property: true, buyer: true, seller: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-navy">Mis transacciones</h1>
          <p className="text-sm text-slate-500">Compras y ventas en las que participas.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/transacciones/nueva-privada"><Plus className="h-4 w-4" /> Transacción privada</Link>
        </Button>
      </div>

      {transactions.length === 0 ? (
        <p className="text-sm text-slate-500">Aún no tienes transacciones.</p>
      ) : (
        <div className="rounded-lg border border-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Referencia</TableHead>
                <TableHead>Propiedad</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Precio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((tx) => (
                <TableRow key={tx.id} className="cursor-pointer">
                  <TableCell>
                    <Link href={`/dashboard/transacciones/${tx.id}`} className="font-medium text-navy hover:underline">
                      {tx.reference}
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">{tx.property.address}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{tx.buyerId === session.user.id ? "Comprador" : "Vendedor"}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge>{stageForStatus(tx.status)}/10 · {transactionStatusLabel(tx)}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{formatUSD(tx.purchasePrice.toString())}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

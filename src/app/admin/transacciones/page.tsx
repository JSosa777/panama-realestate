import Link from "next/link";
import { expireOverdueEscrows } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { formatUSD, formatDate } from "@/lib/utils";
import { StageBar, TransactionStatusBadge } from "@/components/transaction/stage-progress";

export default async function AdminTransactionsPage() {
  await expireOverdueEscrows();
  const transactions = await prisma.transaction.findMany({
    include: { property: true, buyer: true, seller: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Transacciones</h1>
      <div className="rounded-lg border border-border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Referencia</TableHead>
              <TableHead>Propiedad</TableHead>
              <TableHead>Comprador</TableHead>
              <TableHead>Vendedor</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead>Actualizado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell>
                  <Link href={`/dashboard/transacciones/${tx.id}`} className="font-medium text-navy hover:underline">
                    {tx.reference}
                  </Link>
                </TableCell>
                <TableCell className="text-sm text-slate-500">{tx.property.address}</TableCell>
                <TableCell className="text-sm">{tx.buyer.name}</TableCell>
                <TableCell className="text-sm">{tx.seller.name}</TableCell>
                <TableCell><TransactionStatusBadge transaction={tx} /><StageBar status={tx.status} className="mt-2" /></TableCell>
                <TableCell className="font-medium">{formatUSD(tx.purchasePrice.toString())}</TableCell>
                <TableCell className="text-xs text-slate-400">{formatDate(tx.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

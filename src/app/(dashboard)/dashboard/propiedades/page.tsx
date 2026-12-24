import Link from "next/link";
import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { formatUSD } from "@/lib/utils";
import { PROPERTY_TYPE_LABELS, LISTING_STATUS_LABELS } from "@/lib/constants";
import { LISTING_STATUS_VARIANTS } from "@/lib/status-variants";
import { Plus } from "lucide-react";

export default async function MyPropertiesPage() {
  const session = await requireSession();

  const properties = await prisma.property.findMany({
    where: { ownerUserId: session.user.id },
    include: { listing: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-navy">Mis propiedades</h1>
          <p className="text-sm text-slate-500">Propiedades registradas a tu nombre en la plataforma.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/propiedades/nueva"><Plus className="h-4 w-4" /> Nueva propiedad</Link>
        </Button>
      </div>

      {properties.length === 0 ? (
        <p className="text-sm text-slate-500">Aún no has registrado propiedades.</p>
      ) : (
        <div className="rounded-lg border border-border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Propiedad</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Visibilidad</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Precio</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/dashboard/propiedades/${p.id}`} className="font-medium text-navy hover:underline">
                      {p.listing?.title ?? p.address}
                    </Link>
                    <p className="text-xs text-slate-500">Finca {p.fincaNumber} · {p.district}, {p.province}</p>
                  </TableCell>
                  <TableCell>{PROPERTY_TYPE_LABELS[p.propertyType]}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {p.listing?.visibility === "PRIVADA" ? "Privada" : "Pública"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {p.listing ? (
                      <Badge variant={LISTING_STATUS_VARIANTS[p.listing.status]}>{LISTING_STATUS_LABELS[p.listing.status]}</Badge>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>{p.listing ? formatUSD(p.listing.askingPrice.toString()) : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

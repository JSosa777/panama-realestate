import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { TaxDataPanel } from "./tax-data-panel";

export default async function PropertyTaxDataPage({ params }: PageProps<"/dashboard/propiedades/[id]">) {
  const { id } = await params;
  const session = await requireSession();
  const property = await prisma.property.findUnique({
    where: { id },
    select: {
      id: true,
      ownerUserId: true,
      address: true,
      district: true,
      province: true,
      fincaNumber: true,
      codigoUbicacion: true,
      rucDv: true,
      propertyNit: true,
    },
  });
  if (!property || (property.ownerUserId !== session.user.id && session.user.role !== "ADMIN")) notFound();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/propiedades" className="text-sm text-slate-500 hover:text-navy">← Mis propiedades</Link>
        <h1 className="mt-2 text-2xl font-semibold text-navy">{property.address}</h1>
        <p className="text-sm text-slate-500">{property.district}, {property.province}</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Datos fiscales de la finca</CardTitle></CardHeader>
        <CardContent>
          <TaxDataPanel
            propertyId={property.id}
            fincaNumber={property.fincaNumber}
            codigoUbicacion={property.codigoUbicacion}
            rucDv={property.rucDv}
            hasNit={!!property.propertyNit}
          />
        </CardContent>
      </Card>
    </div>
  );
}

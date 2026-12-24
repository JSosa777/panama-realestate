import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, BedDouble, Bath, Car, Ruler, Warehouse, Building2 } from "lucide-react";
import { auth } from "@/lib/auth";
import { getListingDetail } from "@/lib/queries/listings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatUSD } from "@/lib/utils";
import { PROPERTY_TYPE_LABELS } from "@/lib/constants";
import { PhotoGallery } from "./photo-gallery";
import { StartPurchaseDialog } from "./start-purchase-dialog";

export default async function PropertyDetailPage({ params }: PageProps<"/propiedades/[id]">) {
  const { id } = await params;
  const listing = await getListingDetail(id);
  if (!listing || listing.visibility !== "PUBLICA") notFound();

  const session = await auth();
  const { property } = listing;
  const isOwner = session?.user?.id === property.ownerUserId;

  const facts = [
    property.bedrooms != null && { icon: BedDouble, label: `${property.bedrooms} recámaras` },
    property.bathrooms != null && { icon: Bath, label: `${property.bathrooms} baños` },
    property.parkingSpaces != null && { icon: Car, label: `${property.parkingSpaces} estacionamientos` },
    property.constructionArea != null && { icon: Ruler, label: `${property.constructionArea} m² construcción` },
    property.landArea != null && { icon: Ruler, label: `${property.landArea} m² terreno` },
    property.storageSpaces != null && { icon: Warehouse, label: `${property.storageSpaces} depósitos` },
    property.isPH && { icon: Building2, label: `PH ${property.phName ?? ""}` },
  ].filter(Boolean) as { icon: typeof BedDouble; label: string }[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {property.photos.length > 0 ? (
        <PhotoGallery photos={property.photos} title={listing.title} />
      ) : (
        <div className="h-72 w-full rounded-lg bg-gradient-to-br from-navy to-navy-light flex items-center justify-center text-white mb-6">
          <span className="opacity-80">{PROPERTY_TYPE_LABELS[property.propertyType]}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge variant="outline">{PROPERTY_TYPE_LABELS[property.propertyType]}</Badge>
            {listing.isDemo && <Badge variant="amber">Demostración</Badge>}
          </div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">{listing.title}</h1>
          <p className="mt-2 flex items-center gap-1 text-slate-500">
            <MapPin className="h-4 w-4" /> {property.address}, {property.corregimiento}, {property.district}, {property.province}
          </p>

          <div className="mt-6 flex flex-wrap gap-4">
            {facts.map((f, i) => (
              <span key={i} className="flex items-center gap-2 rounded-md bg-surface px-3 py-2 text-sm text-slate-600">
                <f.icon className="h-4 w-4 text-teal" /> {f.label}
              </span>
            ))}
          </div>

          <div className="mt-8">
            <h2 className="font-semibold text-navy">Descripción</h2>
            <p className="mt-2 text-slate-600 whitespace-pre-line">{listing.description || "Sin descripción adicional."}</p>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-surface/50 p-4 text-sm text-slate-500">
            <p className="font-medium text-navy">Identificación registral (declarada por el vendedor)</p>
            <p className="mt-1">Número de finca (folio real): {property.fincaNumber}</p>
            {property.codigoUbicacion && <p>Código de ubicación: {property.codigoUbicacion}</p>}
            <p className="mt-2 text-xs text-amber-700">
              Información proporcionada por el usuario. Pendiente de verificación registral.
            </p>
          </div>
        </div>

        <div>
          <Card>
            <CardContent className="p-5">
              <p className="text-3xl font-bold text-teal">{formatUSD(listing.askingPrice.toString())}</p>
              <p className="text-sm text-slate-500 mt-1">Precio de venta sugerido</p>
              <div className="mt-6">
                {isOwner ? (
                  <p className="text-sm text-slate-500">Esta es tu propiedad publicada.</p>
                ) : session?.user ? (
                  <StartPurchaseDialog propertyId={property.id} askingPrice={Number(listing.askingPrice)} />
                ) : (
                  <Button size="lg" className="w-full" asChild>
                    <Link href={`/iniciar-sesion?callbackUrl=/propiedades/${listing.id}`}>
                      Inicia sesión para comprar
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

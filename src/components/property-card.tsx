import Image from "next/image";
import Link from "next/link";
import { BedDouble, Bath, Car, Ruler, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PublicListing } from "@/lib/queries/listings";
import { formatUSD } from "@/lib/utils";
import { PROPERTY_TYPE_LABELS } from "@/lib/constants";

export function PropertyCard({ listing }: { listing: PublicListing }) {
  const { property } = listing;
  return (
    <Link href={`/propiedades/${listing.id}`}>
      <Card className="overflow-hidden transition-shadow hover:shadow-md h-full flex flex-col">
        <div className="relative h-44 w-full bg-gradient-to-br from-navy to-navy-light flex items-center justify-center text-white">
          {property.photos[0] ? (
            <Image
              src={property.photos[0]}
              alt=""
              fill
              sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
              className="object-cover"
            />
          ) : (
            <span className="text-sm opacity-80">{PROPERTY_TYPE_LABELS[property.propertyType]}</span>
          )}
        </div>
        <CardContent className="flex flex-1 flex-col gap-2 p-4">
          {/* Takes the spare height, so everything below lines up across a row of cards. */}
          <h3 className="mb-auto line-clamp-3 font-semibold text-navy">{listing.title}</h3>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{property.district}, {property.province}</span>
          </p>
          <p className="text-xl font-bold text-teal">{formatUSD(listing.askingPrice.toString())}</p>
          <PropertyFacts property={property} />
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{PROPERTY_TYPE_LABELS[property.propertyType]}</Badge>
            {listing.isDemo && <Badge variant="amber">Demostración</Badge>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

/** Always one row of the same height: rooms and area, or the area on its own (land, offices, shops). */
function PropertyFacts({ property }: { property: PublicListing["property"] }) {
  const rooms = [
    { icon: BedDouble, value: property.bedrooms, label: "Recámaras" },
    { icon: Bath, value: property.bathrooms, label: "Baños" },
    { icon: Car, value: property.parkingSpaces, label: "Estacionamientos" },
  ].filter((room) => room.value != null);
  const area = property.constructionArea ?? property.landArea;
  const areaText = area != null && `${Number(area).toLocaleString("es-PA")} m²`;

  return (
    <div className="flex h-6 items-center gap-3 whitespace-nowrap text-xs text-slate-500" data-testid="property-facts">
      {rooms.map(({ icon: Icon, value, label }) => (
        <span key={label} className="flex items-center gap-1" title={label}>
          <Icon className="h-3.5 w-3.5" aria-hidden /> <span className="sr-only">{label}:</span> {value}
        </span>
      ))}
      {rooms.length > 0
        ? areaText && <span className="flex items-center gap-1"><Ruler className="h-3.5 w-3.5" aria-hidden /> {areaText}</span>
        : (
          <span className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <Ruler className="h-4 w-4 text-teal" aria-hidden />
            {areaText ? `${areaText} de ${property.constructionArea != null ? "construcción" : "terreno"}` : "Área no indicada"}
          </span>
        )}
    </div>
  );
}

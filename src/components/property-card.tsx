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
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-navy line-clamp-2">{listing.title}</h3>
          </div>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5" /> {property.district}, {property.province}
          </p>
          <p className="text-xl font-bold text-teal">{formatUSD(listing.askingPrice.toString())}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-2 text-xs text-slate-500">
            {property.bedrooms != null && (
              <span className="flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {property.bedrooms}</span>
            )}
            {property.bathrooms != null && (
              <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5" /> {property.bathrooms}</span>
            )}
            {property.parkingSpaces != null && (
              <span className="flex items-center gap-1"><Car className="h-3.5 w-3.5" /> {property.parkingSpaces}</span>
            )}
            {(property.constructionArea || property.landArea) != null && (
              <span className="flex items-center gap-1">
                <Ruler className="h-3.5 w-3.5" /> {Number(property.constructionArea ?? property.landArea)} m²
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-2">
            <Badge variant="outline">{PROPERTY_TYPE_LABELS[property.propertyType]}</Badge>
            {listing.isDemo && <Badge variant="amber">Demostración</Badge>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { PublicListing } from "@/lib/queries/listings";
import { cn } from "@/lib/utils";

/** Three listings with photos, each linking to its page. Needs all three to look right. */
export function HeroCollage({ listings }: { listings: PublicListing[] }) {
  if (listings.length < 3) return null;

  return (
    <div className="grid h-56 grid-cols-3 grid-rows-2 gap-2 sm:h-80 sm:gap-3 lg:h-[26rem]" data-testid="hero-collage">
      {listings.map(({ id, title, property }, i) => (
        <Link
          key={id}
          href={`/propiedades/${id}`}
          className={cn(
            "group relative overflow-hidden rounded-lg bg-navy-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
            i === 0 && "col-span-2 row-span-2",
          )}
        >
          <Image
            src={property.photos[0]}
            alt={title}
            fill
            preload={i === 0}
            sizes={i === 0 ? "(min-width: 1024px) 400px, 66vw" : "(min-width: 1024px) 200px, 33vw"}
            className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none"
          />
        </Link>
      ))}
    </div>
  );
}

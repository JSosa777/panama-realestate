import Link from "next/link";
import { propertyFilterSchema } from "@/lib/validations/property";
import { searchListings } from "@/lib/queries/listings";
import { PropertyCard } from "@/components/property-card";
import { FiltersForm } from "./filters-form";
import { Button } from "@/components/ui/button";

export default async function PropertiesPage({
  searchParams,
}: PageProps<"/propiedades">) {
  const rawParams = await searchParams;
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = propertyFilterSchema.parse(flat);
  const { listings, total, page, totalPages } = await searchListings(filters);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-semibold text-navy">Propiedades</h1>
      <p className="mt-1 text-sm text-slate-500">{total} propiedades publicadas</p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-[280px_1fr]">
        <FiltersForm current={flat} />

        <div>
          {listings.length === 0 ? (
            <p className="text-slate-500">No se encontraron propiedades con estos filtros.</p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {listings.map((listing) => (
                <PropertyCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button key={p} variant={p === page ? "default" : "outline"} size="sm" asChild>
                  <Link
                    href={`/propiedades?${new URLSearchParams({
                      ...Object.fromEntries(Object.entries(flat).filter(([, v]) => v) as [string, string][]),
                      page: String(p),
                    }).toString()}`}
                  >
                    {p}
                  </Link>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

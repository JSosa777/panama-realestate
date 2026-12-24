import Link from "next/link";
import { Search, FileText, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroCollage } from "@/components/hero-collage";
import { PropertyCard } from "@/components/property-card";
import { getFeaturedListings } from "@/lib/queries/listings";

export default async function HomePage() {
  const [featured, collage] = await Promise.all([
    getFeaturedListings(6),
    getFeaturedListings(3, { withPhotos: true }),
  ]);

  return (
    <div>
      <section className="bg-navy">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-20">
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold text-white sm:text-5xl text-balance">
              Compra y vende propiedades en Panamá, de principio a fin.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70 lg:mx-0">
              Encuentra tu próxima propiedad o administra tu compraventa inmobiliaria desde una sola plataforma.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button size="lg" variant="teal" asChild>
                <Link href="/propiedades">Explorar propiedades</Link>
              </Button>
              <Button size="lg" variant="secondary" asChild>
                <Link href="/dashboard/transacciones/nueva-privada">Iniciar una transacción</Link>
              </Button>
            </div>
          </div>
          <HeroCollage listings={collage} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold text-navy">Propiedades destacadas</h2>
          <Link href="/propiedades" className="text-sm font-medium text-teal hover:underline flex items-center gap-1">
            Ver todas <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="text-slate-500">Aún no hay propiedades publicadas.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold text-navy text-center mb-12">Cómo funciona</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-light text-teal mb-4">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-navy">1. Encuentra o regístrate</h3>
              <p className="mt-2 text-sm text-slate-500">
                Explora el mercado público o regístrate para iniciar una transacción privada sobre una propiedad no listada.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-light text-teal mb-4">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-navy">2. Inicia y administra</h3>
              <p className="mt-2 text-sm text-slate-500">
                Invita a la contraparte, carga documentos y genera la promesa de compraventa desde el panel de la transacción.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-light text-teal mb-4">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="font-semibold text-navy">3. Completa el cierre</h3>
              <p className="mt-2 text-sm text-slate-500">
                Da seguimiento a documentos, abonos y etapas del cierre hasta la inscripción registral.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

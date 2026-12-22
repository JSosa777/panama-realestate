import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-semibold text-navy">Panamá Inmuebles</p>
            <p className="mt-2 text-sm text-slate-500">
              Compra y venta de propiedades en Panamá, de principio a fin. Esta plataforma
              no sustituye asesoría legal, notarial ni bancaria profesional.
            </p>
          </div>
          <div>
            <p className="font-semibold text-navy">Enlaces</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-500">
              <li><Link href="/propiedades" className="hover:text-navy">Propiedades</Link></li>
              <li><Link href="/como-funciona" className="hover:text-navy">Cómo funciona</Link></li>
              <li><Link href="/terminos" className="hover:text-navy">Términos y condiciones</Link></li>
              <li><Link href="/privacidad" className="hover:text-navy">Privacidad</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-navy">Contacto</p>
            <p className="mt-2 text-sm text-slate-500">contacto@panamainmuebles.local</p>
            <p className="mt-4 text-xs text-slate-400">
              Versión de demostración. Los datos de ejemplo no representan transacciones reales.
            </p>
          </div>
        </div>
        <p className="mt-8 text-xs text-slate-400">
          © {new Date().getFullYear()} Panamá Inmuebles. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}

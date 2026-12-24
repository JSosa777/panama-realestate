import Link from "next/link";
import { Search, FileText, CheckCircle2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export default async function ComoFuncionaPage() {
  const session = await auth();

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-navy">Cómo funciona</h1>
      <p className="mt-4 text-slate-600">
        Panamá Inmuebles te acompaña en la compraventa de bienes raíces, desde encontrar una
        propiedad hasta dar seguimiento administrativo al cierre. La plataforma no sustituye
        asesoría legal, notarial, bancaria ni verificación registral oficial.
      </p>

      <div className="mt-10 grid gap-8 sm:grid-cols-3">
        <div>
          <Search className="h-8 w-8 text-teal" />
          <h2 className="mt-3 font-semibold text-navy">1. Encuentra o regístrate</h2>
          <p className="mt-2 text-sm text-slate-500">
            Explora propiedades públicas en el mercado, o regístrate para iniciar una transacción
            privada usando el número de finca (folio real) de una propiedad no listada.
          </p>
        </div>
        <div>
          <FileText className="h-8 w-8 text-teal" />
          <h2 className="mt-3 font-semibold text-navy">2. Inicia y administra</h2>
          <p className="mt-2 text-sm text-slate-500">
            Invita a la contraparte, carga los documentos requeridos y genera la promesa de
            compraventa en formato DOCX directamente desde el panel de la transacción.
          </p>
        </div>
        <div>
          <CheckCircle2 className="h-8 w-8 text-teal" />
          <h2 className="mt-3 font-semibold text-navy">3. Completa la documentación y cierre</h2>
          <p className="mt-2 text-sm text-slate-500">
            Da seguimiento a tareas, documentos, confirmación de abono y etapas del cierre hasta
            el registro, con evidencia administrada por un administrador de la plataforma.
          </p>
        </div>
      </div>

      <div className="mt-12 flex gap-3 rounded-lg border border-amber/30 bg-amber-light p-5">
        <ShieldAlert className="h-5 w-5 flex-shrink-0 text-amber" />
        <div className="text-sm text-amber-900">
          <p className="font-semibold">Qué NO hace esta plataforma</p>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            <li>No verifica en tiempo real información del Registro Público ni de la DGI/e-Tax.</li>
            <li>No recibe, custodia ni transfiere fondos: no es un servicio de escrow regulado.</li>
            <li>No realiza verificación de identidad (KYC/AML) ni integra con bancos o notarías.</li>
            <li>No genera automáticamente la escritura pública ni la presenta ante el Registro.</li>
          </ul>
        </div>
      </div>

      <section className="mt-12 rounded-lg bg-navy px-6 py-10 text-center">
        <h2 className="text-2xl font-semibold text-white">¿Listo para empezar?</h2>
        <p className="mt-2 text-white/70">Explorar propiedades es libre. Para comprar o vender necesitas una cuenta.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" variant="teal" asChild>
            <Link href="/propiedades">Explorar propiedades</Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            {session?.user ? <Link href="/dashboard">Ir a mi panel</Link> : <Link href="/registro">Crear una cuenta</Link>}
          </Button>
        </div>
      </section>
    </div>
  );
}

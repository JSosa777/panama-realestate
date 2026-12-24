import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-sm font-medium text-teal">Error 404</p>
      <h1 className="mt-2 text-2xl font-semibold text-navy">Página no encontrada</h1>
      <p className="mt-2 text-slate-500">La página no existe o no tienes acceso a ella.</p>
      <div className="mt-6 flex gap-2">
        <Button asChild><Link href="/">Ir al inicio</Link></Button>
        <Button variant="outline" asChild><Link href="/dashboard">Mi panel</Link></Button>
      </div>
    </main>
  );
}

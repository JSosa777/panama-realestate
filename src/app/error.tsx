"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold text-navy">Algo salió mal</h1>
      <p className="mt-2 text-slate-500">Ocurrió un error inesperado. Intenta de nuevo en unos segundos.</p>
      <Button className="mt-6" onClick={() => retry()}>Reintentar</Button>
    </div>
  );
}

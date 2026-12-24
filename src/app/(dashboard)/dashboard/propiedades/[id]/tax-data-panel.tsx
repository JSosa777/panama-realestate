"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { ExternalLink, Eye, EyeOff } from "lucide-react";
import { revealPropertyNit, updatePropertyTaxData } from "@/actions/properties";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { assembleRuc, ETAX_URL } from "@/lib/ruc";

export function TaxDataPanel({
  propertyId,
  fincaNumber,
  codigoUbicacion,
  rucDv,
  hasNit,
}: {
  propertyId: string;
  fincaNumber: string;
  codigoUbicacion: string | null;
  rucDv: string | null;
  hasNit: boolean;
}) {
  const [state, formAction] = useActionState(updatePropertyTaxData, undefined);
  const [nit, setNit] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Datos fiscales guardados", variant: "success" });
    if (state?.error) toast({ title: "Error", description: state.error, variant: "error" });
  }, [state, toast]);

  function reveal() {
    startTransition(async () => {
      const result = await revealPropertyNit(propertyId);
      if (result.error) toast({ title: "Error", description: result.error, variant: "error" });
      setNit(result.nit);
    });
  }

  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-md border border-border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">RUC de la finca</dt>
          <dd className="font-medium text-navy" data-testid="ruc">
            {assembleRuc({ fincaNumber, codigoUbicacion, rucDv }) ?? "Falta el código de ubicación"}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">NIT</dt>
          <dd className="flex items-center gap-2 font-medium text-navy">
            {hasNit ? <span data-testid="nit">{nit ?? "••••••••"}</span> : "Sin registrar"}
            {hasNit && (
              <Button type="button" size="sm" variant="ghost" disabled={isPending} onClick={nit ? () => setNit(undefined) : reveal}>
                {nit ? <EyeOff /> : <Eye />} {nit ? "Ocultar" : "Mostrar"}
              </Button>
            )}
          </dd>
        </div>
      </dl>

      <div className="space-y-3 rounded-md border border-border p-4 text-sm text-slate-600">
        <p className="font-medium text-navy">Consultar el estado tributario</p>
        {hasNit ? (
          <p>
            Entra a e-Tax 2.0 con el RUC y el NIT de la finca para revisar si hay impuestos atrasados y reunir los datos
            para estimar los de la compraventa.
          </p>
        ) : (
          <p className="rounded-md border border-amber/30 bg-amber-light p-3 text-amber-900" data-testid="tax-unavailable">
            <strong>No disponible sin NIT.</strong> Sin el NIT no se puede revisar aquí si la finca tiene impuestos atrasados
            ni ayudar a estimar los de la compraventa. El resto de la transacción no se ve afectado.
          </p>
        )}
        <p>
          La consulta es manual: la plataforma no se conecta con la DGI ni calcula impuestos. El dígito verificador (DV) se
          obtiene en e-Tax, en Registro → Dígito Verificador.
        </p>
        <Button size="sm" variant="outline" asChild>
          <a href={ETAX_URL} target="_blank" rel="noreferrer"><ExternalLink /> Abrir e-Tax 2.0 de la DGI</a>
        </Button>
      </div>

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="propertyId" value={propertyId} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="codigoUbicacion">Código de ubicación</Label>
            <Input key={codigoUbicacion} id="codigoUbicacion" name="codigoUbicacion" defaultValue={codigoUbicacion ?? ""} maxLength={5} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rucDv">Dígito verificador (DV)</Label>
            <Input key={rucDv} id="rucDv" name="rucDv" defaultValue={rucDv ?? ""} maxLength={2} inputMode="numeric" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propertyNit">{hasNit ? "Reemplazar NIT (opcional)" : "NIT de la propiedad (opcional)"}</Label>
          <Input id="propertyNit" name="propertyNit" type="password" autoComplete="new-password" maxLength={100} />
          <p className="text-xs text-slate-500">
            Es la clave de acceso de la finca en e-Tax. Se guarda cifrada, solo la ven el propietario y los
            administradores, y cada consulta queda registrada.
          </p>
        </div>
        <SubmitButton size="sm">Guardar</SubmitButton>
      </form>
    </div>
  );
}

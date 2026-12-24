"use client";

import { useActionState, useState } from "react";
import { createProperty } from "@/actions/properties";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms/submit-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { PROVINCES, PROPERTY_TYPE_LABELS } from "@/lib/constants";
import { assembleRuc } from "@/lib/ruc";
import { cn } from "@/lib/utils";
import { codigoUbicacionSchema } from "@/lib/validations/property";

const STEPS = [
  "Identificación",
  "Características",
  "Comercial",
  "Visibilidad",
  "Revisión",
];

export function PropertyWizard() {
  const [state, formAction] = useActionState(createProperty, undefined);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    fincaNumber: "",
    codigoUbicacion: "",
    propertyNit: "",
    province: "",
    district: "",
    corregimiento: "",
    address: "",
    propertyType: "CASA",
    landArea: "",
    constructionArea: "",
    bedrooms: "",
    bathrooms: "",
    parkingSpaces: "",
    storageSpaces: "",
    isPH: false,
    phName: "",
    title: "",
    description: "",
    askingPrice: "",
    visibility: "PUBLICA",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const isIdentified =
    form.fincaNumber.trim() && codigoUbicacionSchema.safeParse(form.codigoUbicacion).success;

  const canNext = (() => {
    if (step === 0) return isIdentified && form.province && form.district && form.corregimiento && form.address;
    if (step === 1) return !!form.propertyType;
    if (step === 2) return form.title.length >= 5 && Number(form.askingPrice) > 0;
    return true;
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium",
                i === step ? "bg-navy text-white" : i < step ? "bg-teal text-white" : "bg-surface text-slate-400",
              )}
            >
              {i + 1}
            </div>
            <span className={cn("text-sm hidden sm:inline", i === step ? "text-navy font-medium" : "text-slate-400")}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="h-px w-6 bg-border" />}
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          <form action={formAction} className="space-y-5">
            {/* Hidden inputs carry the whole wizard state so the final submit sends everything */}
            {Object.entries(form).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={typeof v === "boolean" ? (v ? "on" : "") : v} />
            ))}

            {step === 0 && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Número de finca (folio real)" value={form.fincaNumber} onChange={(v) => update("fincaNumber", v)} required />
                  <Field label="Código de ubicación" value={form.codigoUbicacion} onChange={(v) => update("codigoUbicacion", v.toUpperCase())} placeholder="Ej. 8001" maxLength={5} required />
                </div>
                <p className="text-xs text-slate-500">
                  El código de ubicación (4 o 5 caracteres) distingue fincas con el mismo número en distintas zonas del país.
                </p>
                <div className="space-y-1.5">
                  <Field label="NIT de la propiedad (opcional)" type="password" autoComplete="new-password" value={form.propertyNit} onChange={(v) => update("propertyNit", v)} maxLength={100} />
                  <p className="text-xs text-slate-500">
                    Es la clave de acceso de la finca en e-Tax 2.0 de la DGI. Con ella, tú o un administrador pueden entrar
                    a revisar si hay impuestos atrasados y reunir los datos para estimar los de la compraventa. Sin ella, esa
                    ayuda no está disponible. La consulta es manual: la plataforma no se conecta con la DGI ni calcula
                    impuestos. Se guarda cifrada; solo tú y los administradores pueden verla, y puedes agregarla después.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="province">Provincia</Label>
                    <Select value={form.province} onValueChange={(v) => update("province", v)}>
                      <SelectTrigger id="province"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                      <SelectContent>
                        {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Field label="Distrito" value={form.district} onChange={(v) => update("district", v)} required />
                  <Field label="Corregimiento" value={form.corregimiento} onChange={(v) => update("corregimiento", v)} required />
                </div>
                <Field label="Dirección" value={form.address} onChange={(v) => update("address", v)} required />
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Tipo de propiedad</Label>
                  <Select value={form.propertyType} onValueChange={(v) => update("propertyType", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(PROPERTY_TYPE_LABELS).map(([k, label]) => (
                        <SelectItem key={k} value={k}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Área de terreno (m²)" type="number" value={form.landArea} onChange={(v) => update("landArea", v)} />
                  <Field label="Área de construcción (m²)" type="number" value={form.constructionArea} onChange={(v) => update("constructionArea", v)} />
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <Field label="Recámaras" type="number" value={form.bedrooms} onChange={(v) => update("bedrooms", v)} />
                  <Field label="Baños" type="number" value={form.bathrooms} onChange={(v) => update("bathrooms", v)} />
                  <Field label="Estacionamientos" type="number" value={form.parkingSpaces} onChange={(v) => update("parkingSpaces", v)} />
                  <Field label="Depósitos" type="number" value={form.storageSpaces} onChange={(v) => update("storageSpaces", v)} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.isPH} onChange={(e) => update("isPH", e.target.checked)} />
                  Es propiedad horizontal (PH)
                </label>
                {form.isPH && (
                  <Field label="Nombre del PH" value={form.phName} onChange={(v) => update("phName", v)} />
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <Field label="Título del anuncio" value={form.title} onChange={(v) => update("title", v)} required />
                <div className="space-y-1.5">
                  <Label>Descripción</Label>
                  <Textarea rows={5} value={form.description} onChange={(e) => update("description", e.target.value)} />
                </div>
                <Field label="Precio de venta (USD)" type="number" value={form.askingPrice} onChange={(v) => update("askingPrice", v)} required />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <Label>Visibilidad</Label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => update("visibility", "PUBLICA")}
                    className={cn(
                      "rounded-lg border p-4 text-left",
                      form.visibility === "PUBLICA" ? "border-teal bg-teal-light" : "border-border",
                    )}
                  >
                    <p className="font-medium text-navy">Pública</p>
                    <p className="text-sm text-slate-500">Aparece en el mercado público de propiedades.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => update("visibility", "PRIVADA")}
                    className={cn(
                      "rounded-lg border p-4 text-left",
                      form.visibility === "PRIVADA" ? "border-teal bg-teal-light" : "border-border",
                    )}
                  >
                    <p className="font-medium text-navy">Privada</p>
                    <p className="text-sm text-slate-500">Nunca aparece públicamente; solo accesible por transacción directa.</p>
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-2 text-sm text-slate-600">
                <p><strong>Número de finca (folio real):</strong> {form.fincaNumber}</p>
                <p><strong>Código de ubicación:</strong> {form.codigoUbicacion}</p>
                <p><strong>RUC de la finca:</strong> {assembleRuc(form)} (falta el dígito verificador)</p>
                <p><strong>NIT:</strong> {form.propertyNit.trim() ? "Indicado (se guarda cifrado)" : "No indicado"}</p>
                <p><strong>Ubicación:</strong> {form.address}, {form.corregimiento}, {form.district}, {form.province}</p>
                <p><strong>Tipo:</strong> {PROPERTY_TYPE_LABELS[form.propertyType]}</p>
                <p><strong>Título:</strong> {form.title}</p>
                <p><strong>Precio:</strong> USD {form.askingPrice}</p>
                <p><strong>Visibilidad:</strong> {form.visibility === "PUBLICA" ? "Pública" : "Privada"}</p>
                <p className="mt-3 rounded-md bg-amber-light border border-amber/30 p-3 text-xs text-amber-900">
                  Información proporcionada por el usuario. Pendiente de verificación registral.
                </p>
                {state?.error && <p className="text-red text-sm">{state.error}</p>}
              </div>
            )}

            <div className="flex justify-between pt-4 border-t border-border">
              <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                Atrás
              </Button>
              {step < STEPS.length - 1 ? (
                <Button type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                  Siguiente
                </Button>
              ) : (
                <SubmitButton>Publicar propiedad</SubmitButton>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function slugifyLabel(label: string) {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  ...inputProps
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
} & Pick<React.ComponentProps<typeof Input>, "required" | "placeholder" | "maxLength" | "autoComplete">) {
  const id = slugifyLabel(label);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} {...inputProps} />
    </div>
  );
}

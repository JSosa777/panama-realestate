"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createPrivateTransaction } from "@/actions/transactions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PROVINCES } from "@/lib/constants";
import { useToast } from "@/components/ui/toast";

export function PrivateTransactionForm() {
  const [state, formAction] = useActionState(createPrivateTransaction, undefined);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success && state.transactionId) {
      toast({ title: "Transacción creada", description: state.emailed
          ? "Enviamos la invitación por correo a la contraparte."
          : "Genera el enlace de invitación y compártelo con la contraparte.", variant: "success" });
      router.push(`/dashboard/transacciones/${state.transactionId}`);
    }
  }, [state, router, toast]);

  return (
    <form action={formAction} className="space-y-8">
      <Card>
        <CardHeader><CardTitle>Identificación de la propiedad</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fincaNumber">Número de finca (folio real)</Label>
            <Input id="fincaNumber" name="fincaNumber" required maxLength={50} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="codigoUbicacion">Código de ubicación</Label>
            <Input id="codigoUbicacion" name="codigoUbicacion" required maxLength={5} placeholder="Ej. 8001" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="province">Provincia</Label>
            <Select name="province" required>
              <SelectTrigger id="province"><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>
                {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="district">Distrito</Label>
            <Input id="district" name="district" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="corregimiento">Corregimiento</Label>
            <Input id="corregimiento" name="corregimiento" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address">Dirección</Label>
            <Input id="address" name="address" required />
          </div>
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="description">Descripción (opcional)</Label>
            <Textarea id="description" name="description" rows={3} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Términos comerciales</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="purchasePrice">Precio acordado (USD)</Label>
            <Input id="purchasePrice" name="purchasePrice" type="number" step="0.01" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="depositPercentage">Abono (%)</Label>
            <Input id="depositPercentage" name="depositPercentage" type="number" defaultValue={10} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cppDeadlineDays">Plazo CPP (días)</Label>
            <Input id="cppDeadlineDays" name="cppDeadlineDays" type="number" defaultValue={90} required />
          </div>
          <p className="text-xs text-slate-500 sm:col-span-3">
            CPP: días para entregar la Carta Promesa de Pago. El cierre se calcula solo: 10 días hábiles después de su entrega.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Características (afectan el checklist documental)</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="requiresPH" /> Propiedad en régimen de propiedad horizontal
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="requiresCorporate" /> Vendedor de naturaleza corporativa
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="requiresMortgageCancellation" /> La propiedad tiene hipoteca o gravamen vigente
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="requiresBankApproval" /> El comprador requiere financiamiento bancario
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Invitar a la contraparte</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="counterpartyRole">Tu contraparte es</Label>
            <Select name="counterpartyRole" required defaultValue="SELLER">
              <SelectTrigger id="counterpartyRole"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SELLER">El vendedor (tú eres el comprador)</SelectItem>
                <SelectItem value="BUYER">El comprador (tú eres el vendedor)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="counterpartyName">Nombre de la contraparte</Label>
            <Input id="counterpartyName" name="counterpartyName" required />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="counterpartyEmail">Correo electrónico de la contraparte</Label>
            <Input id="counterpartyEmail" name="counterpartyEmail" type="email" required />
          </div>
        </CardContent>
      </Card>

      {state?.error && <p className="text-sm text-red">{state.error}</p>}
      <SubmitButton size="lg">Crear transacción e invitar</SubmitButton>
    </form>
  );
}

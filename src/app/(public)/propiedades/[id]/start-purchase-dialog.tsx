"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import { startTransactionFromListing } from "@/actions/transactions";

export function StartPurchaseDialog({ propertyId, askingPrice }: { propertyId: string; askingPrice: number }) {
  const [state, formAction] = useActionState(startTransactionFromListing, undefined);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success && state.transactionId) {
      toast({ title: "Transacción iniciada", description: "Te hemos llevado al panel de la transacción.", variant: "success" });
      router.push(`/dashboard/transacciones/${state.transactionId}`);
    }
  }, [state, router, toast]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">Iniciar compra</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Iniciar transacción de compra</DialogTitle>
          <DialogDescription>
            Confirma los términos comerciales iniciales. Podrás ajustarlos luego junto con el vendedor.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="propertyId" value={propertyId} />
          <div className="space-y-1.5">
            <Label htmlFor="purchasePrice">Precio acordado (USD)</Label>
            <Input id="purchasePrice" name="purchasePrice" type="number" step="0.01" defaultValue={askingPrice} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="depositPercentage">Abono (%)</Label>
              <Input id="depositPercentage" name="depositPercentage" type="number" defaultValue={10} required />
              <p className="text-xs text-slate-400">Sugerido: 10% (requiere revisión legal)</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cppDeadlineDays">Plazo CPP (días)</Label>
              <Input id="cppDeadlineDays" name="cppDeadlineDays" type="number" defaultValue={90} required />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expectedClosingDate">Fecha estimada de cierre</Label>
            <Input id="expectedClosingDate" name="expectedClosingDate" type="date" />
          </div>
          {state?.error && <p className="text-sm text-red">{state.error}</p>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <SubmitButton>Confirmar e iniciar</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

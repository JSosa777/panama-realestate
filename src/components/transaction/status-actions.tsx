"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { advanceTransactionStatus, cancelTransaction } from "@/actions/status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import type { TransitionRule } from "@/lib/state-machine";
import { ShieldAlert, XCircle } from "lucide-react";

export function StatusActions({
  transactionId,
  transitions,
  cancelable,
}: {
  transactionId: string;
  transitions: TransitionRule[];
  cancelable: boolean;
}) {
  const [state, formAction] = useActionState(advanceTransactionStatus, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Estado actualizado", variant: "success" });
    if (state?.error) toast({ title: "No se pudo avanzar", description: state.error, variant: "error" });
  }, [state, toast]);

  if (transitions.length === 0 && !cancelable) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {transitions.map((t) => (
        <AdvanceDialog key={t.to} transactionId={transactionId} transition={t} formAction={formAction} />
      ))}
      {cancelable && <CancelDialog transactionId={transactionId} />}
    </div>
  );
}

function AdvanceDialog({
  transactionId,
  transition,
  formAction,
}: {
  transactionId: string;
  transition: TransitionRule;
  formAction: (formData: FormData) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant={transition.requiresEvidence ? "default" : "teal"}>{transition.label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{transition.label}</DialogTitle>
          <DialogDescription>{transition.prerequisite}</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="transactionId" value={transactionId} />
          <input type="hidden" name="toStatus" value={transition.to} />
          {transition.requiresEvidence && (
            <div className="flex gap-2 rounded-md bg-amber-light border border-amber/30 p-3 text-xs text-amber-900">
              <ShieldAlert className="h-4 w-4 flex-shrink-0" />
              Este cambio representa un hito externo (registral/notarial). Confirma solo si cuentas con evidencia real.
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="note">Nota (opcional)</Label>
            <Textarea id="note" name="note" rows={2} />
          </div>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
            <SubmitButton>Confirmar</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CancelDialog({ transactionId }: { transactionId: string }) {
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const { toast } = useToast();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="destructive"><XCircle className="h-4 w-4" /> Cancelar transacción</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancelar transacción</DialogTitle>
          <DialogDescription>Esta acción no se puede deshacer.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea placeholder="Motivo de la cancelación" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Volver</Button></DialogClose>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await cancelTransaction(transactionId, reason);
                  toast({ title: "Transacción cancelada", variant: "info" });
                })
              }
            >
              Confirmar cancelación
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

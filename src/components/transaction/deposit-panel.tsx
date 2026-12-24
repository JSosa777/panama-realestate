"use client";

import { useActionState, useEffect } from "react";
import { reportDeposit, confirmDeposit } from "@/actions/deposits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileInput } from "@/components/forms/file-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import { formatUSD, formatDateTime } from "@/lib/utils";
import { DEPOSIT_STATUS_LABELS } from "@/lib/constants";
import type { DepositStatus } from "@prisma/client";

interface DepositRow {
  id: string;
  amount: string;
  status: DepositStatus;
  createdAt: Date;
  evidenceKey: string | null;
  rejectionNote: string | null;
}

export function DepositPanel({
  transactionId,
  deposits,
  depositAmount,
  canReport,
  isAdmin,
  usesEscrow,
}: {
  transactionId: string;
  deposits: DepositRow[];
  depositAmount: number;
  canReport: boolean;
  isAdmin: boolean;
  usesEscrow: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-md bg-amber-light border border-amber/30 p-3 text-xs text-amber-900">
        La plataforma no recibe ni custodia fondos en esta versión. La confirmación del abono es
        únicamente un registro administrativo.
      </div>

      <div className="rounded-md border border-border p-4">
        <p className="text-sm text-slate-500">Monto requerido del abono</p>
        <p className="text-2xl font-bold text-navy">{formatUSD(depositAmount)}</p>
      </div>

      {usesEscrow && (
        <p className="text-sm text-slate-600">En esta transacción el abono se entrega al agente fiduciario. Consulta la pestaña Escrow.</p>
      )}

      {canReport && !usesEscrow && <ReportDepositForm transactionId={transactionId} defaultAmount={depositAmount} />}

      <div className="space-y-2">
        {deposits.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no se ha reportado ningún abono.</p>
        ) : (
          deposits.map((d) => <DepositRowItem key={d.id} deposit={d} isAdmin={isAdmin} />)
        )}
      </div>
    </div>
  );
}

function ReportDepositForm({ transactionId, defaultAmount }: { transactionId: string; defaultAmount: number }) {
  const [state, formAction] = useActionState(reportDeposit, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Abono reportado", description: "Un administrador lo revisará.", variant: "success" });
    if (state?.error) toast({ title: "Error", description: state.error, variant: "error" });
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-3 rounded-md border border-border p-4">
      <input type="hidden" name="transactionId" value={transactionId} />
      <p className="font-medium text-sm text-navy">Reportar abono</p>
      <div className="space-y-1.5">
        <Label htmlFor="amount">Monto pagado (USD)</Label>
        <Input id="amount" name="amount" type="number" step="0.01" defaultValue={defaultAmount} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="file">Evidencia de pago (opcional)</Label>
        <FileInput id="file" name="file" accept=".pdf,.jpg,.jpeg,.png" className="text-xs" />
      </div>
      <SubmitButton size="sm">Reportar abono</SubmitButton>
    </form>
  );
}

function DepositRowItem({ deposit, isAdmin }: { deposit: DepositRow; isAdmin: boolean }) {
  const [state, formAction] = useActionState(confirmDeposit, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Decisión registrada", variant: "success" });
    if (state?.error) toast({ title: "Error", description: state.error, variant: "error" });
  }, [state, toast]);

  const variant = deposit.status === "CONFIRMADO" ? "teal" : deposit.status === "RECHAZADO" ? "red" : "amber";
  const pending = deposit.status === "REPORTADO" || deposit.status === "EN_REVISION";

  return (
    <div className="rounded-md border border-border p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-navy">{formatUSD(String(deposit.amount))}</p>
          <p className="text-xs text-slate-500">{formatDateTime(deposit.createdAt)}</p>
          {deposit.evidenceKey && (
            <a href={`/api/deposits/${deposit.id}`} target="_blank" rel="noreferrer" className="text-xs text-teal hover:underline">
              Descargar comprobante
            </a>
          )}
          {deposit.rejectionNote && <p className="text-xs text-red mt-1">Motivo: {deposit.rejectionNote}</p>}
        </div>
        <Badge variant={variant}>{DEPOSIT_STATUS_LABELS[deposit.status]}</Badge>
      </div>
      {isAdmin && pending && (
        <form action={formAction} className="mt-3 space-y-2">
          <input type="hidden" name="depositId" value={deposit.id} />
          <Input name="rejectionNote" placeholder="Motivo de rechazo (si aplica)" className="h-8 text-xs" />
          <div className="flex items-center gap-2">
            <Button type="submit" name="decision" value="CONFIRMADO" size="sm" variant="teal">Confirmar</Button>
            <Button type="submit" name="decision" value="RECHAZADO" size="sm" variant="destructive">Rechazar</Button>
          </div>
        </form>
      )}
    </div>
  );
}

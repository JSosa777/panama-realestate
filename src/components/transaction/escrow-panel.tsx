"use client";

import { useActionState, useEffect, useTransition } from "react";
import { Check, Circle, Clock, Download, FileText, Upload } from "lucide-react";
import { discardEscrow, generateEscrowAgreement, recordEscrowMilestone, type EscrowActionResult } from "@/actions/escrow";
import { FileInput } from "@/components/forms/file-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { panamaDay } from "@/lib/dates";
import {
  ESCROW_AGENT,
  ESCROW_NOTICE,
  FUNDS_BUSINESS_DAYS,
  KYC_BUSINESS_DAYS,
  type EscrowDates,
  type EscrowMilestone,
} from "@/lib/escrow";
import { timeLeft } from "@/lib/holidays";
import { formatDate, formatUSD } from "@/lib/utils";

export function EscrowNotice() {
  return (
    <div className="rounded-md border border-amber/30 bg-amber-light p-3 text-xs text-amber-900">
      <strong>Vista previa simulada.</strong> {ESCROW_NOTICE} La plataforma no recibe ni custodia fondos.
    </div>
  );
}

export interface EscrowPanelProps {
  transactionId: string;
  isAdmin: boolean;
  /** The promise is approved or signed, so the agreement can be prepared. */
  canStart: boolean;
  promiseSigned: boolean;
  /** Label of the cancellation, if the transaction is cancelled. */
  cancelled: string | null;
  /** The milestone whose deadline was missed, if that is why it was cancelled. */
  missed: EscrowMilestone | null;
  escrow:
    | (EscrowDates & {
        id: string;
        amount: string;
        hasFundsEvidence: boolean;
        hasKycEvidence: boolean;
      })
    | null;
}

export function EscrowPanel(props: EscrowPanelProps) {
  const { transactionId, isAdmin, canStart, promiseSigned, cancelled, missed, escrow } = props;
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  function run(action: (id: string) => Promise<EscrowActionResult>) {
    startTransition(async () => {
      const result = await action(transactionId);
      if (result.error) toast({ title: "Error", description: result.error, variant: "error" });
    });
  }

  if (!escrow) {
    return (
      <div className="space-y-4">
        <EscrowNotice />
        <p className="text-sm text-slate-600">
          Opcional: el abono se entrega a {ESCROW_AGENT.name} como agente fiduciario, que lo conserva mientras completa la
          debida diligencia (KYC) de las partes.
        </p>
        {isAdmin && canStart ? (
          <Button size="sm" disabled={isPending} onClick={() => run(generateEscrowAgreement)}>
            <FileText /> Generar contrato de escrow
          </Button>
        ) : (
          <p className="text-sm text-slate-500">
            Un administrador puede generar el contrato cuando la promesa esté aprobada y antes de solicitar el abono.
          </p>
        )}
      </div>
    );
  }

  const file = (name: string) => `/api/escrow/${escrow.id}?file=${name}`;
  const next: EscrowMilestone | null = !escrow.signedAt ? "signed" : !escrow.fundsReceivedAt ? "funds" : !escrow.kycCompletedAt ? "kyc" : null;
  const canRecord = isAdmin && next !== null && (cancelled ? missed === next : next !== "signed" || promiseSigned);

  const steps = [
    {
      key: "signed" as const,
      title: "Firma de la promesa y del contrato de escrow",
      doneAt: escrow.signedAt,
      dueAt: null,
      detail: "Las partes firman ambos documentos fuera de la plataforma.",
      download: escrow.signedAt ? { href: file("signed"), label: "Contrato firmado" } : null,
    },
    {
      key: "funds" as const,
      title: "Fondos recibidos por el agente fiduciario",
      doneAt: escrow.fundsReceivedAt,
      dueAt: escrow.fundsDueAt,
      detail: `${FUNDS_BUSINESS_DAYS} días hábiles desde la firma. Si vence, la transacción se cancela automáticamente sin responsabilidad para las partes. Hasta entonces, la promesa firmada no se entrega.`,
      download: escrow.hasFundsEvidence ? { href: file("funds"), label: "Comprobante" } : null,
    },
    {
      key: "kyc" as const,
      title: "KYC completado",
      doneAt: escrow.kycCompletedAt,
      dueAt: escrow.kycDueAt,
      detail: `${KYC_BUSINESS_DAYS} días hábiles desde la recepción de los fondos. Si vence, la transacción se cancela automáticamente y el agente fiduciario debe devolver los fondos al comprador.`,
      download: isAdmin && escrow.hasKycEvidence ? { href: file("kyc"), label: "Evidencia" } : null,
    },
  ];

  return (
    <div className="space-y-6">
      <EscrowNotice />

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-md border border-border p-4">
        <div>
          <p className="text-sm text-slate-500">Monto a depositar con {ESCROW_AGENT.name}</p>
          <p className="text-2xl font-bold text-navy">{formatUSD(escrow.amount)}</p>
        </div>
        <Button size="sm" variant="outline" asChild>
          <a href={file("agreement")}><Download /> Contrato de escrow (borrador)</a>
        </Button>
      </div>

      {cancelled && <p className="rounded-md border border-red/30 p-3 text-sm font-medium text-red">{cancelled}</p>}

      <ol className="space-y-3">
        {steps.map((step) => {
          const waiting = !step.doneAt && step.dueAt && !cancelled;
          const Icon = step.doneAt ? Check : waiting ? Clock : Circle;
          return (
            <li key={step.key} className="flex gap-3 rounded-md border border-border p-4">
              <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${step.doneAt ? "text-teal" : waiting ? "text-amber" : "text-slate-300"}`} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-navy">{step.title}</p>
                  {step.doneAt ? (
                    <Badge variant="teal">{formatDate(step.doneAt)}</Badge>
                  ) : waiting && step.dueAt ? (
                    <Badge variant="amber">{timeLeft(step.dueAt)}</Badge>
                  ) : (
                    <Badge variant={missed === step.key ? "red" : "outline"}>{missed === step.key ? "No cumplido" : "Pendiente"}</Badge>
                  )}
                </div>
                {step.dueAt && !step.doneAt && (
                  <p className="text-sm text-slate-600">
                    {cancelled ? "Venció" : "Vence"} el <strong>{formatDate(step.dueAt)}</strong>.
                  </p>
                )}
                <p className="text-xs text-slate-500">{step.detail}</p>
                {step.download && (
                  <a href={step.download.href} className="inline-block text-xs text-teal hover:underline">{step.download.label}</a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {isAdmin && next === "signed" && !promiseSigned && !cancelled && (
        <p className="text-sm text-slate-500">Para registrar la firma, carga primero la promesa firmada en su pestaña.</p>
      )}
      {canRecord && (
        <MilestoneForm
          key={next}
          transactionId={transactionId}
          milestone={next}
          title={steps.find((s) => s.key === next)!.title}
          reactivates={!!cancelled}
        />
      )}

      {isAdmin && next === "signed" && !cancelled && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(generateEscrowAgreement)}>
            Volver a generar contrato
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(discardEscrow)}>
            Descartar escrow
          </Button>
        </div>
      )}
    </div>
  );
}

function MilestoneForm({
  transactionId,
  milestone,
  title,
  reactivates,
}: {
  transactionId: string;
  milestone: EscrowMilestone;
  title: string;
  reactivates: boolean;
}) {
  const [state, formAction] = useActionState(recordEscrowMilestone, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Hito registrado", variant: "success" });
    if (state?.error) toast({ title: "Error", description: state.error, variant: "error" });
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-3 rounded-md border border-border p-4">
      <input type="hidden" name="transactionId" value={transactionId} />
      <input type="hidden" name="milestone" value={milestone} />
      <p className="text-sm font-medium text-navy">Registrar hito: {title}</p>
      {reactivates && (
        <p className="text-xs text-slate-500">
          Si esto ocurrió dentro del plazo y no se registró a tiempo, indica la fecha real y la transacción se reactivará.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="occurredOn">Fecha en que ocurrió</Label>
          <Input id="occurredOn" name="occurredOn" type="date" max={panamaDay()} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="escrowFile">{milestone === "signed" ? "Contrato de escrow firmado" : "Evidencia (opcional)"}</Label>
          <FileInput id="escrowFile" name="file" accept=".pdf,.docx,.jpg,.jpeg,.png" required={milestone === "signed"} className="text-xs" />
        </div>
      </div>
      <SubmitButton size="sm"><Upload /> Registrar</SubmitButton>
    </form>
  );
}

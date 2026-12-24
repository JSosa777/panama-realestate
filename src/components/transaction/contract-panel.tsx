"use client";

import { useActionState, useEffect, useTransition } from "react";
import { FileText, Download, Send, Check, Upload } from "lucide-react";
import { generateContractVersion, submitContractForReview, approveContract, uploadSignedContract } from "@/actions/contracts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileInput } from "@/components/forms/file-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatUSD } from "@/lib/utils";
import { CONTRACT_STATUS_LABELS } from "@/lib/constants";

interface ContractRow {
  id: string;
  version: number;
  status: string;
  depositAmount: string;
  depositPercentage: string;
  createdAt: Date;
  signedStorageKey: string | null;
}

export function ContractPanel({
  transactionId,
  contracts,
  isAdmin,
  canEdit,
  defaultDepositPercentage,
  defaultDepositAmount,
  signedWithheld,
}: {
  transactionId: string;
  contracts: ContractRow[];
  isAdmin: boolean;
  canEdit: boolean;
  defaultDepositPercentage: number;
  defaultDepositAmount: number;
  /** Escrow funds are still pending, so the parties cannot get the signed copy yet. */
  signedWithheld: boolean;
}) {
  const [genState, genAction] = useActionState(generateContractVersion, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (genState?.success) toast({ title: "Promesa generada", description: "Nueva versión DOCX creada.", variant: "success" });
    if (genState?.error) toast({ title: "Error", description: genState.error, variant: "error" });
  }, [genState, toast]);

  const latest = contracts[0];

  return (
    <div className="space-y-6">
      <div className="rounded-md bg-amber-light border border-amber/30 p-3 text-xs text-amber-900">
        Documento borrador — requiere revisión legal profesional antes de su firma.
      </div>

      {canEdit && (
        <form action={genAction} className="space-y-4 rounded-md border border-border p-4">
          <input type="hidden" name="transactionId" value={transactionId} />
          <p className="font-medium text-sm text-navy">Generar nueva versión de la promesa</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="depositPercentage">Abono (%)</Label>
              <Input id="depositPercentage" name="depositPercentage" type="number" defaultValue={defaultDepositPercentage} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="depositAmount">Monto del abono (USD)</Label>
              <Input id="depositAmount" name="depositAmount" type="number" step="0.01" defaultValue={defaultDepositAmount} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="depositDeadline">Plazo de abono</Label>
              <Input id="depositDeadline" name="depositDeadline" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cppDeadline">Entrega de la CPP (límite)</Label>
              <Input id="cppDeadline" name="cppDeadline" type="date" />
            </div>
            <p className="col-span-2 text-xs text-slate-500">
              La fecha de cierre se calcula sola: 10 días hábiles después de la Carta Promesa de Pago (CPP). Si no
              indicas un límite, se usa el plazo acordado al iniciar la transacción.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="observations">Observaciones</Label>
            <Textarea id="observations" name="observations" rows={3} />
          </div>
          <SubmitButton size="sm"><FileText className="h-4 w-4" /> Generar DOCX</SubmitButton>
        </form>
      )}

      <div className="space-y-2">
        {contracts.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no se ha generado ninguna versión.</p>
        ) : (
          contracts.map((c) => (
            <ContractVersionRow
              key={c.id}
              contract={c}
              transactionId={transactionId}
              isAdmin={isAdmin}
              isLatest={c.id === latest?.id}
              signedWithheld={signedWithheld}
            />
          ))
        )}
      </div>
    </div>
  );
}

function ContractVersionRow({
  contract,
  transactionId,
  isAdmin,
  isLatest,
  signedWithheld,
}: {
  contract: ContractRow;
  transactionId: string;
  isAdmin: boolean;
  isLatest: boolean;
  signedWithheld: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const [uploadState, uploadAction] = useActionState(uploadSignedContract, undefined);

  useEffect(() => {
    if (uploadState?.success) toast({ title: "Promesa firmada registrada", variant: "success" });
    if (uploadState?.error) toast({ title: "Error", description: uploadState.error, variant: "error" });
  }, [uploadState, toast]);

  function run(action: typeof submitContractForReview) {
    startTransition(async () => {
      const result = await action(transactionId, contract.id);
      if (result.error) toast({ title: "Error", description: result.error, variant: "error" });
    });
  }

  const statusVariant = contract.status === "FIRMADO" ? "teal" : contract.status === "APROBADO" ? "teal" : contract.status === "EN_REVISION" ? "amber" : "outline";

  return (
    <div className="rounded-md border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-slate-400" />
          <div>
            <p className="text-sm font-medium text-navy">
              Versión {contract.version} · Abono {formatUSD(String(contract.depositAmount))} ({String(contract.depositPercentage)}%)
            </p>
            <p className="text-xs text-slate-500">{formatDate(contract.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant}>{CONTRACT_STATUS_LABELS[contract.status] ?? contract.status}</Badge>
          <Button variant="ghost" size="icon" asChild>
            <a href={`/api/contracts/${contract.id}`} target="_blank" rel="noreferrer" aria-label={`Descargar versión ${contract.version}`}>
              <Download className="h-4 w-4" />
            </a>
          </Button>
          {isLatest && contract.status === "BORRADOR" && (
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => run(submitContractForReview)}
            >
              <Send className="h-4 w-4" /> Enviar a revisión
            </Button>
          )}
          {isAdmin && isLatest && contract.status === "EN_REVISION" && (
            <Button size="sm" disabled={isPending} onClick={() => run(approveContract)}>
              <Check className="h-4 w-4" /> Aprobar
            </Button>
          )}
        </div>
      </div>

      {isAdmin && isLatest && contract.status === "APROBADO" && (
        <form action={uploadAction} className="mt-3 flex items-center gap-2">
          <input type="hidden" name="transactionId" value={transactionId} />
          <input type="hidden" name="contractVersionId" value={contract.id} />
          <FileInput name="file" aria-label="Promesa firmada" accept=".pdf,.docx" required className="text-xs flex-1" />
          <SubmitButton size="sm"><Upload className="h-4 w-4" /> Cargar firmada</SubmitButton>
        </form>
      )}

      {contract.signedStorageKey && signedWithheld && (
        <p className="mt-2 text-xs text-amber-700">
          La copia firmada se entrega a las partes cuando el agente fiduciario reciba los fondos.
        </p>
      )}
      {contract.signedStorageKey && (isAdmin || !signedWithheld) && (
        <a href={`/api/contracts/${contract.id}?signed=1`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-teal hover:underline">
          Descargar copia firmada
        </a>
      )}
    </div>
  );
}

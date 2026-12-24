import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TRANSACTION_STAGES, transactionStatusLabel } from "@/lib/constants";
import { stageForStatus } from "@/lib/state-machine";
import { TRANSACTION_STATUS_VARIANTS } from "@/lib/status-variants";
import type { CancellationReason, TransactionStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

export function StageProgress({ status }: { status: TransactionStatus }) {
  const currentStage = status === "CANCELLED" ? 0 : stageForStatus(status);

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[700px] items-start">
        {TRANSACTION_STAGES.map((s, i) => {
          const done = currentStage > s.stage;
          const active = currentStage === s.stage;
          return (
            <div key={s.stage} className="flex flex-1 flex-col items-center text-center">
              <div className="flex w-full items-center">
                <div className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : done || active ? "bg-teal" : "bg-border")} />
                {done ? (
                  <CheckCircle2 className="h-6 w-6 flex-shrink-0 text-teal" />
                ) : (
                  <Circle className={cn("h-6 w-6 flex-shrink-0", active ? "text-navy fill-navy/10" : "text-border")} />
                )}
                <div className={cn("h-0.5 flex-1", i === TRANSACTION_STAGES.length - 1 ? "bg-transparent" : done ? "bg-teal" : "bg-border")} />
              </div>
              <p className={cn("mt-2 text-[11px] leading-tight px-1", active ? "font-semibold text-navy" : "text-slate-400")}>
                {s.stage}. {s.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Compact variant for list rows. A cancelled transaction has no stage to show. */
export function StageBar({ status, className }: { status: TransactionStatus; className?: string }) {
  if (status === "CANCELLED") return null;
  const stage = stageForStatus(status);
  const total = TRANSACTION_STAGES.length;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        role="progressbar"
        aria-label={`Etapa ${stage} de ${total}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={stage}
        className="h-1.5 w-24 flex-shrink-0 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-teal" style={{ width: `${(stage / total) * 100}%` }} />
      </div>
      <span className="whitespace-nowrap text-xs text-slate-500">Etapa {stage}/{total}</span>
    </div>
  );
}

export function TransactionStatusBadge({
  transaction,
  className,
}: {
  transaction: { status: TransactionStatus; cancellationReason: CancellationReason | null };
  className?: string;
}) {
  return (
    <Badge variant={TRANSACTION_STATUS_VARIANTS[transaction.status]} className={className}>
      {transactionStatusLabel(transaction)}
    </Badge>
  );
}

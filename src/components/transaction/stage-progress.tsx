import { CheckCircle2, Circle } from "lucide-react";
import { TRANSACTION_STAGES } from "@/lib/constants";
import { stageForStatus } from "@/lib/state-machine";
import type { TransactionStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

export function StageProgress({ status }: { status: TransactionStatus }) {
  const currentStage = status === "CANCELLED" ? 0 : stageForStatus(status);

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[700px] items-center">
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

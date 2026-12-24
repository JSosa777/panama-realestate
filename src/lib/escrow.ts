import type { CancellationReason, TransactionStatus } from "@prisma/client";
import { panamaDay } from "@/lib/dates";
import { addPanamaBusinessDays } from "@/lib/holidays";
import { formatDate } from "@/lib/utils";

export const ESCROW_AGENT = {
  name: "GALA Trust and Management Services, Inc.",
  license:
    "licencia fiduciaria según Resolución FID No. 10-96, reacreditada por Resolución SBP-FID-A-0030-2017 de la Superintendencia de Bancos de Panamá",
};

export const ESCROW_NOTICE =
  "Este flujo registra hitos administrativos; la firma electrónica real y la integración bancaria con el agente fiduciario aún no están activas.";

export const FUNDS_BUSINESS_DAYS = 2;
export const KYC_BUSINESS_DAYS = 5;

/** The agreement is prepared alongside the promise, before any money is due. */
export const ESCROW_START_STATUSES: TransactionStatus[] = ["CONTRACT_APPROVED", "CONTRACT_SIGNED"];

export interface EscrowDates {
  signedAt: Date | null;
  fundsDueAt: Date | null;
  fundsReceivedAt: Date | null;
  kycDueAt: Date | null;
  kycCompletedAt: Date | null;
}

export type EscrowMilestone = "signed" | "funds" | "kyc";

/** While escrow is unfinished, only its milestones (or a cancellation) move the transaction. */
export function isEscrowPending(escrow: Pick<EscrowDates, "kycCompletedAt"> | null): boolean {
  return !!escrow && !escrow.kycCompletedAt;
}

/** The signed promise is held back from the parties until the agent has the funds. */
export function isPromiseWithheld(escrow: Pick<EscrowDates, "fundsReceivedAt"> | null): boolean {
  return !!escrow && !escrow.fundsReceivedAt;
}

type MilestonePlan =
  | { error: string }
  | {
      error?: undefined;
      escrow: Partial<EscrowDates>;
      transaction: { status: TransactionStatus; cancellationReason: null };
    };

/**
 * Decides what recording a milestone changes. `on` is the day it really happened. An
 * automatic cancellation can be undone by recording a milestone that did happen in time:
 * the deadline judges the event, not how fast an administrator typed it in.
 */
export function planMilestone(input: {
  milestone: EscrowMilestone;
  on: Date;
  today: Date;
  status: TransactionStatus;
  cancellationReason: CancellationReason | null;
  escrow: EscrowDates;
}): MilestonePlan {
  const { milestone, on, today, status, cancellationReason, escrow } = input;
  const day = panamaDay(on);
  if (day > panamaDay(today)) return { error: "La fecha no puede ser futura." };

  const isOpen = (timeout: CancellationReason) =>
    status === "DEPOSIT_PENDING" || (status === "CANCELLED" && cancellationReason === timeout);

  if (milestone === "signed") {
    if (escrow.signedAt) return { error: "La firma ya fue registrada." };
    if (status !== "CONTRACT_SIGNED") return { error: "Primero registra la promesa firmada." };
    const fundsDueAt = addPanamaBusinessDays(on, FUNDS_BUSINESS_DAYS);
    if (panamaDay(fundsDueAt) < panamaDay(today)) {
      return { error: `Con esa fecha de firma, el plazo de los fondos ya venció el ${formatDate(fundsDueAt)}.` };
    }
    return { escrow: { signedAt: on, fundsDueAt }, transaction: { status: "DEPOSIT_PENDING", cancellationReason: null } };
  }

  if (milestone === "funds") {
    if (!escrow.signedAt || !escrow.fundsDueAt) return { error: "Primero registra la firma." };
    if (escrow.fundsReceivedAt) return { error: "Los fondos ya fueron registrados." };
    if (!isOpen("ESCROW_FUNDS_TIMEOUT")) return { error: "La transacción ya no espera fondos." };
    if (day < panamaDay(escrow.signedAt)) return { error: "La fecha no puede ser anterior a la firma." };
    if (day > panamaDay(escrow.fundsDueAt)) return { error: "Los fondos se recibieron fuera del plazo." };
    return {
      escrow: { fundsReceivedAt: on, kycDueAt: addPanamaBusinessDays(on, KYC_BUSINESS_DAYS) },
      transaction: { status: "DEPOSIT_PENDING", cancellationReason: null },
    };
  }

  if (!escrow.fundsReceivedAt || !escrow.kycDueAt) return { error: "Primero registra la recepción de fondos." };
  if (escrow.kycCompletedAt) return { error: "El KYC ya fue registrado." };
  if (!isOpen("ESCROW_KYC_TIMEOUT")) return { error: "La transacción ya no espera el KYC." };
  if (day < panamaDay(escrow.fundsReceivedAt)) {
    return { error: "La fecha no puede ser anterior a la recepción de fondos." };
  }
  if (day > panamaDay(escrow.kycDueAt)) return { error: "El KYC se completó fuera del plazo." };
  return { escrow: { kycCompletedAt: on }, transaction: { status: "DEPOSIT_CONFIRMED", cancellationReason: null } };
}

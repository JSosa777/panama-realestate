import { addDays } from "date-fns";
import type { DocumentType, TransactionStatus } from "@prisma/client";
import type { TransactionFlags } from "@/lib/checklist";
import { panamaDay, parseDateOnly } from "@/lib/dates";
import { addPanamaBusinessDays } from "@/lib/holidays";

export const CLOSING_BUSINESS_DAYS = 10;

/** Closing target: 10 business days (no weekends or national holidays) after CPP delivery. */
export function closingDateFromCpp(cppDate: Date): Date {
  return addPanamaBusinessDays(cppDate, CLOSING_BUSINESS_DAYS);
}

/** Last day to deliver the CPP, counted in calendar days from `start`. */
export function cppDeadlineFrom(start: Date, cppDeadlineDays: number): Date {
  return addDays(parseDateOnly(panamaDay(start)), cppDeadlineDays);
}

/** Before the CPP exists, the closing date is projected from its agreed deadline. */
export function projectedClosingDate(start: Date, cppDeadlineDays: number): Date {
  return closingDateFromCpp(cppDeadlineFrom(start, cppDeadlineDays));
}

/** From a signed promise until the deed is signed: CPP delivery and notary appointment. */
export const SCHEDULING_STATUSES: TransactionStatus[] = [
  "CONTRACT_SIGNED",
  "DEPOSIT_PENDING",
  "DEPOSIT_CONFIRMED",
  "CLOSING_DOCUMENTS_PENDING",
  "READY_FOR_CLOSING",
];

/** Originals may still be checked off once the deed is signed. */
export const ORIGINALS_STATUSES: TransactionStatus[] = [...SCHEDULING_STATUSES, "DEED_SIGNED"];

export interface RequiredOriginal {
  type: DocumentType;
  party: "BUYER" | "SELLER";
}

/** Originals each party must physically bring to the notary. */
export function requiredOriginals(flags: TransactionFlags): RequiredOriginal[] {
  const seller: DocumentType[] = [
    "CEDULA_VENDEDOR",
    "EVIDENCIA_PROPIEDAD",
    "PAZ_Y_SALVO_MUNICIPAL",
    "PAZ_Y_SALVO_IDAAN",
  ];
  if (flags.requiresPH) seller.push("CERTIFICADO_PH");
  // RESOLUCION_CORPORATIVA is the "acta" in which the company authorizes the sale.
  if (flags.requiresCorporate) seller.push("RESOLUCION_CORPORATIVA", "REGISTRO_CORPORATIVO", "REPRESENTACION_LEGAL");
  if (flags.requiresMortgageCancellation) seller.push("CANCELACION_HIPOTECA");

  return [
    ...seller.map((type) => ({ type, party: "SELLER" as const })),
    { type: "CEDULA_COMPRADOR", party: "BUYER" },
  ];
}

import type { DocumentType } from "@prisma/client";
import { BASE_DOCUMENT_TYPES } from "@/lib/constants";

export interface TransactionFlags {
  requiresPH: boolean;
  requiresCorporate: boolean;
  requiresMortgageCancellation: boolean;
  requiresBankApproval: boolean;
}

/** Centralizes which document types a transaction needs, based on its manually-set characteristics. */
export function requiredDocumentTypes(flags: TransactionFlags): DocumentType[] {
  const types: DocumentType[] = [...BASE_DOCUMENT_TYPES] as DocumentType[];

  if (flags.requiresPH) types.push("CERTIFICADO_PH");
  if (flags.requiresCorporate) {
    types.push("REGISTRO_CORPORATIVO", "RESOLUCION_CORPORATIVA", "REPRESENTACION_LEGAL");
  }
  if (flags.requiresMortgageCancellation) types.push("CANCELACION_HIPOTECA");
  if (flags.requiresBankApproval) types.push("APROBACION_BANCARIA");

  return types;
}

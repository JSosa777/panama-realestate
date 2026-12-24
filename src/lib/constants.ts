import type { CancellationReason, TransactionStatus } from "@prisma/client";

export const PROVINCES = [
  "Bocas del Toro",
  "Coclé",
  "Colón",
  "Chiriquí",
  "Darién",
  "Herrera",
  "Los Santos",
  "Panamá",
  "Panamá Oeste",
  "Veraguas",
  "Guna Yala",
  "Emberá",
  "Ngäbe-Buglé",
] as const;

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  CASA: "Casa",
  APARTAMENTO: "Apartamento",
  TERRENO: "Terreno",
  LOCAL_COMERCIAL: "Local comercial",
  OFICINA: "Oficina",
  OTRO: "Otro",
};

export const LISTING_STATUS_LABELS: Record<string, string> = {
  BORRADOR: "Borrador",
  PUBLICADA: "Publicada",
  PAUSADA: "Pausada",
  VENDIDA: "Vendida",
  RETIRADA: "Retirada",
};

export const TRANSACTION_STAGES = [
  { stage: 1, key: "CREATED", label: "Transacción iniciada" },
  { stage: 2, key: "INFORMATION_PENDING", label: "Información de las partes" },
  { stage: 3, key: "DOCUMENTS_PENDING", label: "Verificación documental" },
  { stage: 4, key: "CONTRACT_DRAFT", label: "Promesa de compraventa" },
  { stage: 5, key: "DEPOSIT_CONFIRMED", label: "Confirmación de abono" },
  { stage: 6, key: "CLOSING_DOCUMENTS_PENDING", label: "Documentos de cierre" },
  { stage: 7, key: "READY_FOR_CLOSING", label: "Preparación de escritura" },
  { stage: 8, key: "DEED_SIGNED", label: "Firma" },
  { stage: 9, key: "REGISTRY_FILED", label: "Inscripción" },
  { stage: 10, key: "CLOSED", label: "Cierre" },
] as const;

export const TRANSACTION_STATUS_LABELS: Record<string, string> = {
  CREATED: "Transacción iniciada",
  COUNTERPARTY_PENDING: "Esperando contraparte",
  INFORMATION_PENDING: "Información de las partes",
  DOCUMENTS_PENDING: "Verificación documental",
  CONTRACT_DRAFT: "Promesa de compraventa (borrador)",
  CONTRACT_REVIEW: "Promesa en revisión",
  CONTRACT_APPROVED: "Promesa aprobada",
  CONTRACT_SIGNED: "Promesa firmada",
  DEPOSIT_PENDING: "Abono pendiente",
  DEPOSIT_CONFIRMED: "Abono confirmado",
  CLOSING_DOCUMENTS_PENDING: "Documentos de cierre pendientes",
  READY_FOR_CLOSING: "Listo para escritura",
  DEED_SIGNED: "Escritura firmada",
  REGISTRY_FILED: "Presentado en el Registro",
  REGISTERED: "Inscrito",
  CLOSED: "Cerrado",
  CANCELLED: "Cancelado",
};

export const CANCELLATION_REASON_LABELS: Record<CancellationReason, string> = {
  MANUAL: "Cancelado",
  ESCROW_FUNDS_TIMEOUT: "Cancelada automáticamente: fondos no recibidos a tiempo",
  ESCROW_KYC_TIMEOUT: "Cancelada automáticamente: KYC no completado a tiempo",
};

export function transactionStatusLabel(transaction: {
  status: TransactionStatus;
  cancellationReason: CancellationReason | null;
}): string {
  return transaction.cancellationReason
    ? CANCELLATION_REASON_LABELS[transaction.cancellationReason]
    : TRANSACTION_STATUS_LABELS[transaction.status];
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  CEDULA_COMPRADOR: "Cédula del comprador",
  CEDULA_VENDEDOR: "Cédula del vendedor",
  EVIDENCIA_PROPIEDAD: "Evidencia de propiedad",
  PROMESA_COMPRAVENTA: "Promesa de compraventa",
  PAZ_Y_SALVO_MUNICIPAL: "Paz y salvo de impuesto de inmueble",
  PAZ_Y_SALVO_IDAAN: "Paz y salvo IDAAN",
  CERTIFICADO_CPP: "Carta Promesa de Pago (CPP)",
  ESCRITURA_BORRADOR: "Borrador de escritura pública",
  CERTIFICADO_PH: "Certificado de propiedad horizontal",
  REGISTRO_CORPORATIVO: "Registro corporativo del vendedor",
  RESOLUCION_CORPORATIVA: "Acta / resolución corporativa",
  REPRESENTACION_LEGAL: "Evidencia de representación legal",
  CANCELACION_HIPOTECA: "Cancelación de hipoteca",
  APROBACION_BANCARIA: "Aprobación bancaria del comprador",
  EVIDENCIA_DEPOSITO: "Evidencia de depósito",
  OTRO: "Otro documento",
};

export const BASE_DOCUMENT_TYPES = [
  "CEDULA_COMPRADOR",
  "CEDULA_VENDEDOR",
  "EVIDENCIA_PROPIEDAD",
  "PROMESA_COMPRAVENTA",
  "PAZ_Y_SALVO_MUNICIPAL",
  "PAZ_Y_SALVO_IDAAN",
  "CERTIFICADO_CPP",
  "ESCRITURA_BORRADOR",
] as const;

export const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  CARGADO: "Cargado",
  EN_REVISION: "En revisión",
  APROBADO: "Aprobado",
  RECHAZADO: "Rechazado",
};

export const CONTRACT_STATUS_LABELS: Record<string, string> = {
  BORRADOR: "Borrador",
  EN_REVISION: "En revisión",
  APROBADO: "Aprobada",
  FIRMADO: "Firmada",
};

export const USER_ROLE_LABELS: Record<string, string> = {
  BUYER: "Comprador",
  SELLER: "Vendedor",
  ADMIN: "Administrador",
};

export const DEMO_EMAIL_DOMAIN = "@demo.panama-inmuebles.local";

export const DEPOSIT_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  REPORTADO: "Reportado por comprador",
  EN_REVISION: "En revisión",
  CONFIRMADO: "Confirmado",
  RECHAZADO: "Rechazado",
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_PROGRESO: "En progreso",
  COMPLETADA: "Completada",
  VENCIDA: "Vencida",
};

export const TASK_PRIORITY_LABELS: Record<string, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
};

export const DEFAULT_DEPOSIT_PERCENTAGE = 10;
export const DEFAULT_CPP_DEADLINE_DAYS = 90;
export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Vercel Functions reject request bodies over 4.5MB; keep in sync with next.config.ts. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4MB";
export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
];

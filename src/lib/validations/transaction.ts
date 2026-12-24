import { z } from "zod";
import { DocumentType } from "@prisma/client";
import { codigoUbicacionSchema } from "@/lib/validations/property";

export const startTransactionFromListingSchema = z.object({
  propertyId: z.string().min(1),
  purchasePrice: z.coerce.number().positive(),
  depositPercentage: z.coerce.number().min(0).max(100).default(10),
  cppDeadlineDays: z.coerce.number().int().min(1).max(1095).default(90),
  requiresPH: z.coerce.boolean().default(false),
  requiresCorporate: z.coerce.boolean().default(false),
  requiresMortgageCancellation: z.coerce.boolean().default(false),
  requiresBankApproval: z.coerce.boolean().default(false),
});

export const privateTransactionSchema = z.object({
  fincaNumber: z.string().trim().min(1, "El número de finca es requerido").max(50),
  codigoUbicacion: codigoUbicacionSchema,
  province: z.string().trim().min(1),
  district: z.string().trim().min(1),
  corregimiento: z.string().trim().min(1),
  address: z.string().trim().min(1),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  purchasePrice: z.coerce.number().positive(),
  depositPercentage: z.coerce.number().min(0).max(100).default(10),
  cppDeadlineDays: z.coerce.number().int().min(1).max(1095).default(90),
  counterpartyRole: z.enum(["BUYER", "SELLER"]),
  counterpartyEmail: z.string().trim().email("Correo inválido"),
  counterpartyName: z.string().trim().min(1, "El nombre de la contraparte es requerido"),
  requiresPH: z.coerce.boolean().default(false),
  requiresCorporate: z.coerce.boolean().default(false),
  requiresMortgageCancellation: z.coerce.boolean().default(false),
  requiresBankApproval: z.coerce.boolean().default(false),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(1),
});

export const uploadDocumentSchema = z.object({
  transactionId: z.string().min(1),
  documentType: z.enum(DocumentType),
});

export const reviewDocumentSchema = z.object({
  documentId: z.string().min(1),
  status: z.enum(["APROBADO", "RECHAZADO"]),
  reviewNote: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const contractVariablesSchema = z.object({
  transactionId: z.string().min(1),
  depositPercentage: z.coerce.number().min(0).max(100),
  depositAmount: z.coerce.number().positive(),
  depositDeadline: z.string().optional().or(z.literal("")),
  cppDeadline: z.string().optional().or(z.literal("")),
  observations: z.string().trim().max(5000).optional().or(z.literal("")),
});

export const reportDepositSchema = z.object({
  transactionId: z.string().min(1),
  amount: z.coerce.number().positive(),
});

export const confirmDepositSchema = z.object({
  depositId: z.string().min(1),
  decision: z.enum(["CONFIRMADO", "RECHAZADO"]),
  rejectionNote: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const createTaskSchema = z.object({
  transactionId: z.string().min(1),
  title: z.string().trim().min(1, "El título es requerido").max(200),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  assignedTo: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  priority: z.enum(["BAJA", "MEDIA", "ALTA"]).default("MEDIA"),
  stage: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateTaskStatusSchema = z.object({
  taskId: z.string().min(1),
  status: z.enum(["PENDIENTE", "EN_PROGRESO", "COMPLETADA", "VENCIDA"]),
});

export const advanceStatusSchema = z.object({
  transactionId: z.string().min(1),
  toStatus: z.string().min(1),
  note: z.string().trim().max(2000).optional().or(z.literal("")),
});

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");

export const recordCppSchema = z.object({
  transactionId: z.string().min(1),
  deliveredOn: dateOnly,
});

export const escrowMilestoneSchema = z.object({
  transactionId: z.string().min(1),
  milestone: z.enum(["signed", "funds", "kyc"]),
  occurredOn: dateOnly,
});

export const notaryAppointmentSchema = z.object({
  transactionId: z.string().min(1),
  scheduledAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Fecha y hora inválidas"),
  notaryName: z.string().trim().min(1, "La notaría es requerida").max(200),
  address: z.string().trim().min(1, "La dirección es requerida").max(300),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});

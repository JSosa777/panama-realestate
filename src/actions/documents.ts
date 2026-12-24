"use server";

import { revalidatePath } from "next/cache";
import { requireSession, loadAuthorizedTransaction } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { storeUpload } from "@/lib/uploads";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { reviewDocumentSchema, uploadDocumentSchema } from "@/lib/validations/transaction";
import { DOCUMENT_TYPE_LABELS } from "@/lib/constants";

export interface DocActionResult {
  success: boolean;
  error?: string;
}

export async function uploadTransactionDocument(
  _prev: DocActionResult | undefined,
  formData: FormData,
): Promise<DocActionResult> {
  const parsed = uploadDocumentSchema.safeParse({
    transactionId: formData.get("transactionId"),
    documentType: formData.get("documentType"),
  });
  const file = formData.get("file") as File | null;

  if (!parsed.success || !file || file.size === 0) {
    return { success: false, error: "Faltan datos o archivo." };
  }
  const { transactionId, documentType } = parsed.data;

  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller && !isAdmin) return { success: false, error: "No autorizado." };

  if (transaction.status === "COUNTERPARTY_PENDING") {
    return { success: false, error: "Podrás cargar documentos cuando la contraparte acepte la invitación." };
  }

  const upload = await storeUpload(`transactions/${transaction.id}/documents`, file);
  if (upload.error !== undefined) return { success: false, error: upload.error };

  await prisma.transactionDocument.create({
    data: {
      transactionId: transaction.id,
      documentType,
      fileName: file.name,
      storageKey: upload.key,
      mimeType: file.type,
      sizeBytes: file.size,
      uploadedBy: session.user.id,
      status: "CARGADO",
    },
  });

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "DOCUMENT_UPLOADED",
    metadata: { documentType, fileName: file.name },
  });

  const otherPartyId = session.user.id === transaction.buyerId ? transaction.sellerId : transaction.buyerId;
  await notifyUser({
    userId: otherPartyId,
    transactionId: transaction.id,
    title: "Nuevo documento cargado",
    message: `Se cargó el documento "${DOCUMENT_TYPE_LABELS[documentType] ?? documentType}" en la transacción ${transaction.reference}.`,
  });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function reviewTransactionDocument(
  _prev: DocActionResult | undefined,
  formData: FormData,
): Promise<DocActionResult> {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") return { success: false, error: "Solo un administrador puede revisar documentos." };

  const parsed = reviewDocumentSchema.safeParse({
    documentId: formData.get("documentId"),
    status: formData.get("status"),
    reviewNote: formData.get("reviewNote") || "",
  });
  if (!parsed.success) return { success: false, error: "Datos inválidos." };

  const doc = await prisma.transactionDocument.update({
    where: { id: parsed.data.documentId },
    data: {
      status: parsed.data.status,
      reviewedBy: session.user.id,
      reviewedAt: new Date(),
      reviewNote: parsed.data.reviewNote || null,
    },
    include: { transaction: true },
  });

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: doc.transactionId,
    action: "DOCUMENT_REVIEWED",
    metadata: { documentId: doc.id, status: parsed.data.status },
  });

  await notifyUser({
    userId: doc.uploadedBy,
    transactionId: doc.transactionId,
    title: parsed.data.status === "APROBADO" ? "Documento aprobado" : "Documento rechazado",
    message: `Tu documento "${DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType}" fue ${parsed.data.status === "APROBADO" ? "aprobado" : "rechazado"}.`,
  });

  revalidatePath(`/dashboard/transacciones/${doc.transactionId}`);
  return { success: true };
}

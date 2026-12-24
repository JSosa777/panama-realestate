"use server";

import { revalidatePath } from "next/cache";
import { loadAuthorizedTransaction } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { storage, buildStorageKey } from "@/lib/storage";
import { storeUpload } from "@/lib/uploads";
import { buildPromiseAgreementDocx } from "@/lib/documents/promise-agreement";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { contractVariablesSchema } from "@/lib/validations/transaction";
import { closingDateFromCpp, cppDeadlineFrom } from "@/lib/closing";
import { parseDateOnly } from "@/lib/dates";
import { canTransition, actorForRole } from "@/lib/state-machine";

export interface ContractActionResult {
  success: boolean;
  error?: string;
}

export async function generateContractVersion(
  _prev: ContractActionResult | undefined,
  formData: FormData,
): Promise<ContractActionResult> {
  const transactionId = formData.get("transactionId") as string;
  const parsed = contractVariablesSchema.safeParse({
    transactionId,
    depositPercentage: formData.get("depositPercentage"),
    depositAmount: formData.get("depositAmount"),
    depositDeadline: formData.get("depositDeadline") || "",
    cppDeadline: formData.get("cppDeadline") || "",
    observations: formData.get("observations") || "",
  });
  if (!parsed.success) return { success: false, error: "Datos inválidos." };

  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller && !isAdmin) return { success: false, error: "No autorizado." };

  const data = parsed.data;
  const depositDeadline = data.depositDeadline ? parseDateOnly(data.depositDeadline) : null;
  const cppDeadline = data.cppDeadline
    ? parseDateOnly(data.cppDeadline)
    : cppDeadlineFrom(new Date(), transaction.cppDeadlineDays);
  const closingDeadline = closingDateFromCpp(cppDeadline);
  const lastVersion = await prisma.contractVersion.findFirst({
    where: { transactionId },
    orderBy: { version: "desc" },
  });
  const nextVersion = (lastVersion?.version ?? 0) + 1;

  const docxBuffer = await buildPromiseAgreementDocx({
    reference: transaction.reference,
    version: nextVersion,
    buyerName: transaction.buyer.name,
    buyerEmail: transaction.buyer.email,
    sellerName: transaction.seller.name,
    sellerEmail: transaction.seller.email,
    fincaNumber: transaction.property.fincaNumber,
    codigoUbicacion: transaction.property.codigoUbicacion,
    province: transaction.property.province,
    district: transaction.property.district,
    corregimiento: transaction.property.corregimiento,
    address: transaction.property.address,
    purchasePrice: Number(transaction.purchasePrice),
    depositPercentage: data.depositPercentage,
    depositAmount: data.depositAmount,
    depositDeadline,
    closingDeadline,
    cppDeadline,
    requiresPH: transaction.requiresPH,
    requiresCorporate: transaction.requiresCorporate,
    requiresMortgageCancellation: transaction.requiresMortgageCancellation,
    requiresBankApproval: transaction.requiresBankApproval,
    observations: data.observations,
    generatedAt: new Date(),
  });

  const storageKey = buildStorageKey(`transactions/${transaction.id}/contracts`, `promesa-v${nextVersion}.docx`);
  try {
    await storage.putObject(storageKey, docxBuffer);
  } catch (err) {
    console.error("Error guardando promesa:", err);
    return { success: false, error: "No se pudo guardar el documento. Intenta de nuevo en unos minutos." };
  }

  await prisma.contractVersion.create({
    data: {
      transactionId: transaction.id,
      version: nextVersion,
      storageKey,
      status: "BORRADOR",
      depositPercentage: data.depositPercentage,
      depositAmount: data.depositAmount,
      depositDeadline,
      closingDeadline,
      cppDeadline,
      observations: data.observations || null,
      createdBy: session.user.id,
    },
  });

  const actors = actorForRole(session.user.role, isBuyer, isSeller);
  const transition = canTransition(transaction.status, "CONTRACT_DRAFT", actors);
  if (transition.allowed) {
    await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "CONTRACT_DRAFT" } });
  }

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "CONTRACT_VERSION_GENERATED",
    metadata: { version: nextVersion },
  });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function submitContractForReview(
  transactionId: string,
  contractVersionId: string,
): Promise<ContractActionResult> {
  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller && !isAdmin) return { success: false, error: "No autorizado." };

  const contract = transaction.contracts.find((c) => c.id === contractVersionId);
  if (contract?.status !== "BORRADOR") return { success: false, error: "Esta versión no se puede enviar a revisión." };
  // A new draft may also replace a version already under review or approved, but never a signed one.
  if (!["CONTRACT_DRAFT", "CONTRACT_REVIEW", "CONTRACT_APPROVED"].includes(transaction.status)) {
    return { success: false, error: "La transacción no está en la etapa de promesa de compraventa." };
  }

  await prisma.contractVersion.update({ where: { id: contractVersionId }, data: { status: "EN_REVISION" } });
  await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "CONTRACT_REVIEW" } });

  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "CONTRACT_SUBMITTED_FOR_REVIEW" });
  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function approveContract(transactionId: string, contractVersionId: string): Promise<ContractActionResult> {
  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isAdmin) return { success: false, error: "Solo un administrador puede aprobar la promesa." };

  const contract = transaction.contracts.find((c) => c.id === contractVersionId);
  if (contract?.status !== "EN_REVISION" || !["CONTRACT_REVIEW", "CONTRACT_APPROVED"].includes(transaction.status)) {
    return { success: false, error: "Esta versión no está en revisión." };
  }

  await prisma.contractVersion.update({ where: { id: contractVersionId }, data: { status: "APROBADO" } });
  const tx = await prisma.transaction.update({ where: { id: transactionId }, data: { status: "CONTRACT_APPROVED" } });

  await logAuditEvent({ actorId: session.user.id, transactionId, action: "CONTRACT_APPROVED" });
  await notifyUser({ userId: tx.buyerId, transactionId, title: "Promesa aprobada", message: "La promesa de compraventa fue aprobada por un administrador." });
  await notifyUser({ userId: tx.sellerId, transactionId, title: "Promesa aprobada", message: "La promesa de compraventa fue aprobada por un administrador." });
  revalidatePath(`/dashboard/transacciones/${transactionId}`);
  return { success: true };
}

export async function uploadSignedContract(
  _prev: ContractActionResult | undefined,
  formData: FormData,
): Promise<ContractActionResult> {
  const transactionId = formData.get("transactionId") as string;
  const contractVersionId = formData.get("contractVersionId") as string;
  const file = formData.get("file") as File | null;
  if (!transactionId || !contractVersionId || !file || file.size === 0) {
    return { success: false, error: "Falta el archivo firmado." };
  }

  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isAdmin) return { success: false, error: "Solo un administrador puede registrar la promesa firmada." };

  const contract = transaction.contracts.find((c) => c.id === contractVersionId);
  if (contract?.status !== "APROBADO" || !["CONTRACT_APPROVED", "CONTRACT_SIGNED"].includes(transaction.status)) {
    return { success: false, error: "Solo se puede registrar la firma de una promesa aprobada." };
  }

  const upload = await storeUpload(`transactions/${transactionId}/contracts/signed`, file);
  if (upload.error !== undefined) return { success: false, error: upload.error };

  await prisma.contractVersion.update({
    where: { id: contractVersionId },
    data: { status: "FIRMADO", signedStorageKey: upload.key },
  });
  await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      status: "CONTRACT_SIGNED",
      // Until the CPP is delivered, project from the deadline actually signed.
      ...(!transaction.cppDeliveredAt && contract.cppDeadline
        ? { expectedClosingDate: closingDateFromCpp(contract.cppDeadline) }
        : {}),
    },
  });

  await logAuditEvent({ actorId: session.user.id, transactionId, action: "CONTRACT_SIGNED_UPLOADED" });
  revalidatePath(`/dashboard/transacciones/${transactionId}`);
  return { success: true };
}

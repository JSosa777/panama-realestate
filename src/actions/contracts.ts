"use server";

import { revalidatePath } from "next/cache";
import { requireSession, loadAuthorizedTransaction } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { storage, buildStorageKey } from "@/lib/storage";
import { buildPromiseAgreementDocx } from "@/lib/documents/promise-agreement";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { contractVariablesSchema } from "@/lib/validations/transaction";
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
    closingDeadline: formData.get("closingDeadline") || "",
    cppDeadline: formData.get("cppDeadline") || "",
    observations: formData.get("observations") || "",
  });
  if (!parsed.success) return { success: false, error: "Datos inválidos." };

  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller && !isAdmin) return { success: false, error: "No autorizado." };

  const data = parsed.data;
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
    registryIdentifier: transaction.property.registryIdentifier,
    province: transaction.property.province,
    district: transaction.property.district,
    corregimiento: transaction.property.corregimiento,
    address: transaction.property.address,
    purchasePrice: Number(transaction.purchasePrice),
    depositPercentage: data.depositPercentage,
    depositAmount: data.depositAmount,
    depositDeadline: data.depositDeadline ? new Date(data.depositDeadline) : null,
    closingDeadline: data.closingDeadline ? new Date(data.closingDeadline) : null,
    cppDeadline: data.cppDeadline ? new Date(data.cppDeadline) : null,
    requiresPH: transaction.requiresPH,
    requiresCorporate: transaction.requiresCorporate,
    requiresMortgageCancellation: transaction.requiresMortgageCancellation,
    requiresBankApproval: transaction.requiresBankApproval,
    observations: data.observations,
    generatedAt: new Date(),
  });

  const storageKey = buildStorageKey(`transactions/${transaction.id}/contracts`, `promesa-v${nextVersion}.docx`);
  await storage.putObject(storageKey, docxBuffer);

  await prisma.contractVersion.create({
    data: {
      transactionId: transaction.id,
      version: nextVersion,
      storageKey,
      status: "BORRADOR",
      depositPercentage: data.depositPercentage,
      depositAmount: data.depositAmount,
      depositDeadline: data.depositDeadline ? new Date(data.depositDeadline) : null,
      closingDeadline: data.closingDeadline ? new Date(data.closingDeadline) : null,
      cppDeadline: data.cppDeadline ? new Date(data.cppDeadline) : null,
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

export async function submitContractForReview(transactionId: string, contractVersionId: string) {
  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller && !isAdmin) throw new Error("No autorizado");

  await prisma.contractVersion.update({ where: { id: contractVersionId }, data: { status: "EN_REVISION" } });
  await prisma.transaction.update({ where: { id: transaction.id }, data: { status: "CONTRACT_REVIEW" } });

  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "CONTRACT_SUBMITTED_FOR_REVIEW" });
  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
}

export async function approveContract(transactionId: string, contractVersionId: string) {
  const session = await requireSession();
  if (session.user.role !== "ADMIN") throw new Error("Solo un administrador puede aprobar la promesa.");

  await prisma.contractVersion.update({ where: { id: contractVersionId }, data: { status: "APROBADO" } });
  const tx = await prisma.transaction.update({ where: { id: transactionId }, data: { status: "CONTRACT_APPROVED" } });

  await logAuditEvent({ actorId: session.user.id, transactionId, action: "CONTRACT_APPROVED" });
  await notifyUser({ userId: tx.buyerId, transactionId, title: "Promesa aprobada", message: "La promesa de compraventa fue aprobada por un administrador." });
  await notifyUser({ userId: tx.sellerId, transactionId, title: "Promesa aprobada", message: "La promesa de compraventa fue aprobada por un administrador." });
  revalidatePath(`/dashboard/transacciones/${transactionId}`);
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

  const session = await requireSession();
  if (session.user.role !== "ADMIN") return { success: false, error: "Solo un administrador puede registrar la promesa firmada." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const storageKey = buildStorageKey(`transactions/${transactionId}/contracts/signed`, file.name);
  await storage.putObject(storageKey, buffer);

  await prisma.contractVersion.update({
    where: { id: contractVersionId },
    data: { status: "FIRMADO", signedStorageKey: storageKey },
  });
  await prisma.transaction.update({ where: { id: transactionId }, data: { status: "CONTRACT_SIGNED" } });

  await logAuditEvent({ actorId: session.user.id, transactionId, action: "CONTRACT_SIGNED_UPLOADED" });
  revalidatePath(`/dashboard/transacciones/${transactionId}`);
  return { success: true };
}

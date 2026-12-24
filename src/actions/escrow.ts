"use server";

import { revalidatePath } from "next/cache";
import { loadAuthorizedTransaction } from "@/lib/access";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { parseDateOnly } from "@/lib/dates";
import { buildEscrowAgreementDocx } from "@/lib/documents/escrow-agreement";
import { ESCROW_START_STATUSES, planMilestone, type EscrowMilestone } from "@/lib/escrow";
import { lockTransaction } from "@/lib/escrow-expiry";
import { prisma } from "@/lib/prisma";
import { buildStorageKey, storage } from "@/lib/storage";
import { storeUpload } from "@/lib/uploads";
import { formatDate } from "@/lib/utils";
import { escrowMilestoneSchema } from "@/lib/validations/transaction";

export interface EscrowActionResult {
  success: boolean;
  error?: string;
}

const fail = (error: string): EscrowActionResult => ({ success: false, error });

/** Generates the draft agreement, or replaces it while nobody has signed. */
export async function generateEscrowAgreement(transactionId: string): Promise<EscrowActionResult> {
  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isAdmin) return fail("Solo un administrador puede generar el contrato de escrow.");
  if (transaction.escrow?.signedAt) return fail("El contrato de escrow ya fue firmado.");

  const promise = transaction.contracts.find((c) => c.status === "APROBADO" || c.status === "FIRMADO");
  if (!promise || !ESCROW_START_STATUSES.includes(transaction.status)) {
    return fail("El contrato de escrow se genera cuando la promesa está aprobada y antes de solicitar el abono.");
  }

  const { property } = transaction;
  const docx = await buildEscrowAgreementDocx({
    reference: transaction.reference,
    buyerName: transaction.buyer.name,
    buyerEmail: transaction.buyer.email,
    sellerName: transaction.seller.name,
    sellerEmail: transaction.seller.email,
    fincaNumber: property.fincaNumber,
    codigoUbicacion: property.codigoUbicacion,
    address: property.address,
    district: property.district,
    province: property.province,
    purchasePrice: Number(transaction.purchasePrice),
    amount: Number(promise.depositAmount),
    generatedAt: new Date(),
  });

  const agreementKey = buildStorageKey(`transactions/${transaction.id}/escrow`, "contrato-escrow.docx");
  try {
    await storage.putObject(agreementKey, docx);
  } catch (err) {
    console.error("Error guardando contrato de escrow:", err);
    return fail("No se pudo guardar el documento. Intenta de nuevo en unos minutos.");
  }

  const data = { agreementKey, amount: promise.depositAmount };
  await prisma.escrowRecord.upsert({
    where: { transactionId: transaction.id },
    create: { transactionId: transaction.id, ...data },
    update: data,
  });
  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "ESCROW_AGREEMENT_GENERATED" });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

/** Goes back to the plain deposit flow. Only possible before anything is signed. */
export async function discardEscrow(transactionId: string): Promise<EscrowActionResult> {
  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!isAdmin) return fail("Solo un administrador puede descartar el contrato de escrow.");

  const { count } = await prisma.escrowRecord.deleteMany({ where: { transactionId: transaction.id, signedAt: null } });
  if (count === 0) return fail("Un contrato de escrow firmado no se puede descartar.");
  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "ESCROW_DISCARDED" });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

const MILESTONES: Record<EscrowMilestone, { action: string; evidence: "signedKey" | "fundsEvidenceKey" | "kycEvidenceKey" }> = {
  signed: { action: "ESCROW_SIGNED", evidence: "signedKey" },
  funds: { action: "ESCROW_FUNDS_RECEIVED", evidence: "fundsEvidenceKey" },
  kyc: { action: "ESCROW_KYC_COMPLETED", evidence: "kycEvidenceKey" },
};

/** Records by hand something that happened outside the platform. Nothing is signed, paid or verified here. */
export async function recordEscrowMilestone(
  _prev: EscrowActionResult | undefined,
  formData: FormData,
): Promise<EscrowActionResult> {
  const parsed = escrowMilestoneSchema.safeParse({
    transactionId: formData.get("transactionId"),
    milestone: formData.get("milestone"),
    occurredOn: formData.get("occurredOn"),
  });
  if (!parsed.success) return fail("Indica la fecha del hito.");
  const { milestone, occurredOn } = parsed.data;
  const on = parseDateOnly(occurredOn);
  if (Number.isNaN(on.getTime())) return fail("Fecha inválida.");

  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(parsed.data.transactionId);
  if (!isAdmin) return fail("Solo un administrador puede registrar hitos del escrow.");
  if (!transaction.escrow) return fail("Esta transacción no tiene un contrato de escrow.");

  const { action, evidence } = MILESTONES[milestone];
  const precheck = planMilestone({ milestone, on, today: new Date(), ...transaction, escrow: transaction.escrow });
  if (precheck.error !== undefined) return fail(precheck.error);

  // The promise may have been regenerated with another deposit since the draft was made.
  const promise = transaction.contracts.find((c) => c.status === "FIRMADO");
  if (milestone === "signed" && !promise?.depositAmount.equals(transaction.escrow.amount)) {
    return fail("El monto no coincide con el abono de la promesa firmada. Vuelve a generar el contrato de escrow.");
  }

  const file = formData.get("file") as File | null;
  let evidenceKey: string | undefined;
  if (file && file.size > 0) {
    const upload = await storeUpload(`transactions/${transaction.id}/escrow`, file);
    if (upload.error !== undefined) return fail(upload.error);
    evidenceKey = upload.key;
  } else if (milestone === "signed") {
    return fail("Adjunta la copia firmada del contrato de escrow.");
  }

  // Decide again under lock: the state may have changed while the file was uploading.
  const plan = await prisma.$transaction(async (tx) => {
    await lockTransaction(tx, transaction.id);
    const current = await tx.transaction.findUniqueOrThrow({ where: { id: transaction.id }, include: { escrow: true } });
    if (!current.escrow) return { error: "El contrato de escrow fue descartado." };
    const result = planMilestone({ milestone, on, today: new Date(), ...current, escrow: current.escrow });
    if (result.error !== undefined) return result;
    await tx.escrowRecord.update({ where: { id: current.escrow.id }, data: { ...result.escrow, [evidence]: evidenceKey } });
    await tx.transaction.update({ where: { id: current.id }, data: result.transaction });
    return { ...result, reactivated: current.status === "CANCELLED" };
  });
  if (plan.error !== undefined) return fail(plan.error);

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action,
    metadata: { occurredOn, reactivated: plan.reactivated },
  });

  const { title, message } = {
    signed: {
      title: "Contratos firmados",
      message: `Se registró la firma. El agente fiduciario debe recibir los fondos a más tardar el ${formatDate(plan.escrow.fundsDueAt)}; de lo contrario, la transacción se cancela automáticamente.`,
    },
    funds: {
      title: "Fondos recibidos por el agente fiduciario",
      message: `La promesa firmada ya está disponible. El KYC debe completarse a más tardar el ${formatDate(plan.escrow.kycDueAt)}; de lo contrario, la transacción se cancela automáticamente.`,
    },
    kyc: { title: "KYC completado", message: "La transacción continúa con los documentos de cierre." },
  }[milestone];
  for (const userId of new Set([transaction.buyerId, transaction.sellerId])) {
    await notifyUser({
      userId,
      transactionId: transaction.id,
      title,
      message: `Transacción ${transaction.reference}: ${message} (Registro administrativo.)`,
    });
  }

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

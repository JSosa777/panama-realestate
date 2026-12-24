"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { sendEmailSafe } from "@/lib/email";
import { generateReference } from "@/lib/utils";
import {
  startTransactionFromListingSchema,
  privateTransactionSchema,
} from "@/lib/validations/transaction";
import { DEFAULT_CPP_DEADLINE_DAYS, DEFAULT_DEPOSIT_PERCENTAGE, INVITATION_TTL_MS } from "@/lib/constants";

export interface ActionResult {
  success: boolean;
  error?: string;
  transactionId?: string;
}

export async function startTransactionFromListing(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Debes iniciar sesión." };

  const parsed = startTransactionFromListingSchema.safeParse({
    propertyId: formData.get("propertyId"),
    purchasePrice: formData.get("purchasePrice"),
    depositPercentage: formData.get("depositPercentage") || DEFAULT_DEPOSIT_PERCENTAGE,
    cppDeadlineDays: formData.get("cppDeadlineDays") || DEFAULT_CPP_DEADLINE_DAYS,
    expectedClosingDate: formData.get("expectedClosingDate") || "",
  });

  if (!parsed.success) return { success: false, error: "Datos inválidos." };
  const data = parsed.data;

  const property = await prisma.property.findUnique({ where: { id: data.propertyId }, include: { listing: true } });
  if (property?.listing?.visibility !== "PUBLICA" || property.listing.status !== "PUBLICADA") {
    return { success: false, error: "Esta propiedad no está disponible para la compra." };
  }
  if (property.ownerUserId === session.user.id) {
    return { success: false, error: "No puedes iniciar una compra sobre tu propia propiedad." };
  }

  const depositAmount = (data.purchasePrice * data.depositPercentage) / 100;

  const transaction = await prisma.transaction.create({
    data: {
      reference: generateReference(),
      propertyId: property.id,
      buyerId: session.user.id,
      sellerId: property.ownerUserId,
      purchasePrice: data.purchasePrice,
      depositPercentage: data.depositPercentage,
      depositAmount,
      cppDeadlineDays: data.cppDeadlineDays,
      expectedClosingDate: data.expectedClosingDate ? new Date(data.expectedClosingDate) : undefined,
      status: "INFORMATION_PENDING",
    },
  });

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "TRANSACTION_CREATED_FROM_LISTING",
    metadata: { propertyId: property.id },
  });

  await notifyUser({
    userId: property.ownerUserId,
    transactionId: transaction.id,
    title: "Nueva transacción iniciada",
    message: `Un comprador inició una transacción sobre tu propiedad (referencia ${transaction.reference}).`,
  });

  revalidatePath("/dashboard/transacciones");
  return { success: true, transactionId: transaction.id };
}

export async function createPrivateTransaction(
  _prev: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Debes iniciar sesión." };

  const parsed = privateTransactionSchema.safeParse({
    fincaNumber: formData.get("fincaNumber"),
    registryIdentifier: formData.get("registryIdentifier"),
    province: formData.get("province"),
    district: formData.get("district"),
    corregimiento: formData.get("corregimiento"),
    address: formData.get("address"),
    description: formData.get("description") || "",
    purchasePrice: formData.get("purchasePrice"),
    depositPercentage: formData.get("depositPercentage") || DEFAULT_DEPOSIT_PERCENTAGE,
    cppDeadlineDays: formData.get("cppDeadlineDays") || DEFAULT_CPP_DEADLINE_DAYS,
    expectedClosingDate: formData.get("expectedClosingDate") || "",
    counterpartyRole: formData.get("counterpartyRole"),
    counterpartyEmail: formData.get("counterpartyEmail"),
    counterpartyName: formData.get("counterpartyName"),
    requiresPH: formData.get("requiresPH") === "on",
    requiresCorporate: formData.get("requiresCorporate") === "on",
    requiresMortgageCancellation: formData.get("requiresMortgageCancellation") === "on",
    requiresBankApproval: formData.get("requiresBankApproval") === "on",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  if (data.counterpartyEmail.toLowerCase() === session.user.email.toLowerCase()) {
    return { success: false, error: "La contraparte debe tener un correo distinto al tuyo." };
  }
  const existing = await prisma.property.findUnique({ where: { registryIdentifier: data.registryIdentifier } });
  if (existing) {
    return { success: false, error: "Ya existe una propiedad registrada con este folio real." };
  }

  // Placeholder: when the inviter is the buyer, the real seller has not registered yet.
  // The property owner is reassigned to the counterparty once they accept the invitation.
  const property = await prisma.property.create({
    data: {
      ownerUserId: session.user.id,
      fincaNumber: data.fincaNumber,
      registryIdentifier: data.registryIdentifier,
      province: data.province,
      district: data.district,
      corregimiento: data.corregimiento,
      address: data.address,
      propertyType: "OTRO",
      description: data.description || null,
      isCorporateSeller: data.requiresCorporate,
      isEncumbered: data.requiresMortgageCancellation,
    },
  });

  const depositAmount = (data.purchasePrice * data.depositPercentage) / 100;

  // The counterparty does not have an account yet. Both slots start as the inviter's id
  // (satisfying the required relation); the invitation-acceptance flow overwrites whichever
  // slot matches the invited role with the real counterparty id.
  const transaction = await prisma.transaction.create({
    data: {
      reference: generateReference(),
      propertyId: property.id,
      buyerId: session.user.id,
      sellerId: session.user.id,
      purchasePrice: data.purchasePrice,
      depositPercentage: data.depositPercentage,
      depositAmount,
      cppDeadlineDays: data.cppDeadlineDays,
      expectedClosingDate: data.expectedClosingDate ? new Date(data.expectedClosingDate) : undefined,
      status: "COUNTERPARTY_PENDING",
      requiresPH: data.requiresPH,
      requiresCorporate: data.requiresCorporate,
      requiresMortgageCancellation: data.requiresMortgageCancellation,
      requiresBankApproval: data.requiresBankApproval,
    },
  });

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  await prisma.transactionInvitation.create({
    data: {
      transactionId: transaction.id,
      email: data.counterpartyEmail,
      role: data.counterpartyRole,
      tokenHash,
      expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
    },
  });

  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "PRIVATE_TRANSACTION_CREATED",
    metadata: { counterpartyEmail: data.counterpartyEmail, counterpartyRole: data.counterpartyRole },
  });

  await sendEmailSafe({
    to: data.counterpartyEmail,
    subject: `Invitación a transacción inmobiliaria ${transaction.reference}`,
    body: `Hola ${data.counterpartyName},\n\n${session.user.name} te invitó a participar en una transacción inmobiliaria privada (referencia ${transaction.reference}) como ${data.counterpartyRole === "BUYER" ? "comprador" : "vendedor"}.\n\nInicia sesión o regístrate con este correo (${data.counterpartyEmail}) y visita /invitaciones/${rawToken} para aceptar.\n\nEste es un enlace de un solo uso, válido por 7 días.`,
  });

  revalidatePath("/dashboard/transacciones");
  return { success: true, transactionId: transaction.id };
}

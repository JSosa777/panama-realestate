"use server";

import { revalidatePath } from "next/cache";
import { loadAuthorizedTransaction } from "@/lib/access";
import { logAuditEvent, notifyUser } from "@/lib/audit";
import { closingDateFromCpp, ORIGINALS_STATUSES, requiredOriginals, SCHEDULING_STATUSES } from "@/lib/closing";
import { panamaDay, parseDateOnly, parsePanamaDateTime } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateTime } from "@/lib/utils";
import { notaryAppointmentSchema, recordCppSchema } from "@/lib/validations/transaction";

export interface ClosingActionResult {
  success: boolean;
  error?: string;
}

const fail = (error: string): ClosingActionResult => ({ success: false, error });

async function notifyParties(
  transaction: { id: string; buyerId: string; sellerId: string },
  title: string,
  message: string,
) {
  for (const userId of new Set([transaction.buyerId, transaction.sellerId])) {
    await notifyUser({ userId, transactionId: transaction.id, title, message });
  }
}

export async function recordCppDelivery(
  _prev: ClosingActionResult | undefined,
  formData: FormData,
): Promise<ClosingActionResult> {
  const parsed = recordCppSchema.safeParse({
    transactionId: formData.get("transactionId"),
    deliveredOn: formData.get("deliveredOn"),
  });
  if (!parsed.success) return fail("Indica la fecha de entrega de la CPP.");

  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(parsed.data.transactionId);
  if (!isAdmin) return fail("Solo un administrador puede registrar la entrega de la CPP.");
  if (!SCHEDULING_STATUSES.includes(transaction.status)) {
    return fail("La CPP se registra después de firmar la promesa y antes de firmar la escritura.");
  }
  if (parsed.data.deliveredOn > panamaDay()) return fail("La fecha de entrega no puede ser futura.");

  const cppDeliveredAt = parseDateOnly(parsed.data.deliveredOn);
  if (Number.isNaN(cppDeliveredAt.getTime())) return fail("Fecha inválida.");
  const expectedClosingDate = closingDateFromCpp(cppDeliveredAt);

  await prisma.transaction.update({ where: { id: transaction.id }, data: { cppDeliveredAt, expectedClosingDate } });
  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "CPP_DELIVERED",
    metadata: { deliveredOn: parsed.data.deliveredOn, expectedClosingDate: expectedClosingDate.toISOString() },
  });
  await notifyParties(
    transaction,
    "CPP entregada",
    `Se registró la entrega de la Carta Promesa de Pago en la transacción ${transaction.reference}. Corresponde pagar los impuestos y firmar la escritura a más tardar el ${formatDate(expectedClosingDate)}.`,
  );

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function scheduleNotaryAppointment(
  _prev: ClosingActionResult | undefined,
  formData: FormData,
): Promise<ClosingActionResult> {
  const parsed = notaryAppointmentSchema.safeParse({
    transactionId: formData.get("transactionId"),
    scheduledAt: formData.get("scheduledAt"),
    notaryName: formData.get("notaryName"),
    address: formData.get("address"),
    notes: formData.get("notes") || "",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");

  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(parsed.data.transactionId);
  if (!isAdmin) return fail("Solo un administrador puede programar la cita.");
  if (!SCHEDULING_STATUSES.includes(transaction.status)) return fail("La cita no se puede programar en esta etapa.");
  if (!transaction.cppDeliveredAt) return fail("Primero registra la entrega de la CPP.");

  const scheduledAt = parsePanamaDateTime(parsed.data.scheduledAt);
  if (!(scheduledAt.getTime() > Date.now())) return fail("La cita debe ser en una fecha futura.");

  const details = {
    scheduledAt,
    notaryName: parsed.data.notaryName,
    address: parsed.data.address,
    notes: parsed.data.notes || null,
  };
  await prisma.notaryAppointment.upsert({
    where: { transactionId: transaction.id },
    create: { transactionId: transaction.id, ...details },
    // Attendance was confirmed for the previous details, not for these.
    update: { ...details, buyerConfirmedAt: null, sellerConfirmedAt: null },
  });

  const rescheduled = !!transaction.notaryAppointment;
  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: rescheduled ? "NOTARY_APPOINTMENT_RESCHEDULED" : "NOTARY_APPOINTMENT_SCHEDULED",
    metadata: { scheduledAt: scheduledAt.toISOString(), notaryName: details.notaryName },
  });
  await notifyParties(
    transaction,
    rescheduled ? "Cita en notaría reprogramada" : "Cita en notaría programada",
    `Firma de escritura de la transacción ${transaction.reference}: ${formatDateTime(scheduledAt)}, ${details.notaryName}, ${details.address}. Confirma tu asistencia y lleva los documentos originales.`,
  );

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

/** `scheduledAt` is the date the user saw, so a reschedule in between is never confirmed blindly. */
export async function confirmAttendance(transactionId: string, scheduledAt: Date): Promise<ClosingActionResult> {
  const { session, transaction, isBuyer, isSeller } = await loadAuthorizedTransaction(transactionId);
  if (!isBuyer && !isSeller) return fail("Solo el comprador o el vendedor confirman su asistencia.");
  if (!SCHEDULING_STATUSES.includes(transaction.status)) return fail("La cita ya no está vigente.");

  const now = new Date();
  const { count } = await prisma.notaryAppointment.updateMany({
    where: { transactionId: transaction.id, scheduledAt },
    data: { ...(isBuyer ? { buyerConfirmedAt: now } : {}), ...(isSeller ? { sellerConfirmedAt: now } : {}) },
  });
  if (count === 0) return fail("La cita cambió. Revisa la nueva fecha antes de confirmar.");

  await logAuditEvent({ actorId: session.user.id, transactionId: transaction.id, action: "NOTARY_ATTENDANCE_CONFIRMED" });
  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

/** Parties mark an original as ready to bring; an administrator marks it as seen at the notary. */
export async function setOriginalStatus(
  transactionId: string,
  documentType: string,
  step: "prepared" | "verified",
  done: boolean,
): Promise<ClosingActionResult> {
  const { session, transaction, isBuyer, isSeller, isAdmin } = await loadAuthorizedTransaction(transactionId);
  if (!ORIGINALS_STATUSES.includes(transaction.status)) return fail("Los originales no se gestionan en esta etapa.");

  const original = requiredOriginals(transaction).find((o) => o.type === documentType);
  if (!original) return fail("Documento no requerido.");

  if (step === "verified") {
    if (!isAdmin) return fail("Solo un administrador verifica los originales.");
  } else if (!(original.party === "SELLER" ? isSeller : isBuyer) && !isAdmin) {
    return fail("Este original le corresponde a la otra parte.");
  }

  const at = done ? new Date() : null;
  const data = step === "verified" ? { verifiedAt: at, verifiedBy: done ? session.user.id : null } : { preparedAt: at };
  await prisma.originalDocument.upsert({
    where: { transactionId_documentType: { transactionId: transaction.id, documentType: original.type } },
    create: { transactionId: transaction.id, documentType: original.type, ...data },
    update: data,
  });
  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: step === "verified" ? "ORIGINAL_VERIFIED" : "ORIGINAL_PREPARED",
    metadata: { documentType: original.type, done },
  });

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

export async function assignRepresentative(
  _prev: ClosingActionResult | undefined,
  formData: FormData,
): Promise<ClosingActionResult> {
  const { session, transaction, isAdmin } = await loadAuthorizedTransaction(String(formData.get("transactionId")));
  if (!isAdmin) return fail("Solo un administrador puede asignar al representante.");
  if (["CLOSED", "CANCELLED"].includes(transaction.status)) return fail("La transacción ya terminó.");

  const representative = await prisma.user.findFirst({
    where: { id: String(formData.get("representativeId")), role: "ADMIN", status: "ACTIVE" },
    select: { id: true, name: true },
  });
  if (!representative) return fail("Selecciona un administrador activo.");
  if (representative.id === transaction.representativeId) return { success: true };

  await prisma.transaction.update({ where: { id: transaction.id }, data: { representativeId: representative.id } });
  await logAuditEvent({
    actorId: session.user.id,
    transactionId: transaction.id,
    action: "REPRESENTATIVE_ASSIGNED",
    metadata: { representativeId: representative.id, name: representative.name },
  });
  if (representative.id !== session.user.id) {
    await notifyUser({
      userId: representative.id,
      transactionId: transaction.id,
      title: "Eres representante de una transacción",
      message: `Te asignaron la custodia de la escritura y los trámites bancarios y registrales de la transacción ${transaction.reference}.`,
    });
  }

  revalidatePath(`/dashboard/transacciones/${transaction.id}`);
  return { success: true };
}

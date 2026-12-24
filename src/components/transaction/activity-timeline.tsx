import { formatDateTime } from "@/lib/utils";

interface AuditRow {
  id: string;
  action: string;
  createdAt: Date;
  actor: { name: string } | null;
  metadata: unknown;
}

const ACTION_LABELS: Record<string, string> = {
  TRANSACTION_CREATED_FROM_LISTING: "Transacción iniciada desde un anuncio",
  PRIVATE_TRANSACTION_CREATED: "Transacción privada creada",
  INVITATION_LINK_CREATED: "Enlace de invitación generado",
  INVITATION_ACCEPTED: "Invitación aceptada",
  DOCUMENT_UPLOADED: "Documento cargado",
  DOCUMENT_REVIEWED: "Documento revisado",
  CONTRACT_VERSION_GENERATED: "Nueva versión de la promesa generada",
  CONTRACT_SUBMITTED_FOR_REVIEW: "Promesa enviada a revisión",
  CONTRACT_APPROVED: "Promesa aprobada",
  CONTRACT_SIGNED_UPLOADED: "Promesa firmada cargada",
  DEPOSIT_REPORTED: "Abono reportado",
  DEPOSIT_DECISION: "Decisión sobre abono registrada",
  CPP_DELIVERED: "Entrega de la CPP registrada",
  NOTARY_APPOINTMENT_SCHEDULED: "Cita en notaría programada",
  NOTARY_APPOINTMENT_RESCHEDULED: "Cita en notaría reprogramada",
  NOTARY_ATTENDANCE_CONFIRMED: "Asistencia a la notaría confirmada",
  ORIGINAL_PREPARED: "Original para la firma actualizado",
  ORIGINAL_VERIFIED: "Verificación de original actualizada",
  REPRESENTATIVE_ASSIGNED: "Representante asignado",
  ESCROW_AGREEMENT_GENERATED: "Contrato de escrow generado (borrador)",
  ESCROW_DISCARDED: "Escrow descartado",
  ESCROW_SIGNED: "Escrow: firma registrada",
  ESCROW_FUNDS_RECEIVED: "Escrow: recepción de fondos registrada",
  ESCROW_KYC_COMPLETED: "Escrow: KYC registrado",
  TRANSACTION_AUTO_CANCELLED: "Transacción cancelada automáticamente por plazo vencido",
  TASK_CREATED: "Tarea creada",
  TASK_STATUS_CHANGED: "Estado de tarea actualizado",
  STATUS_TRANSITION: "Cambio de estado de la transacción",
  TRANSACTION_CANCELLED: "Transacción cancelada",
  TRANSACTION_CLOSED: "Transacción cerrada",
};

export function ActivityTimeline({ events }: { events: AuditRow[] }) {
  if (events.length === 0) return <p className="text-sm text-slate-500">Sin actividad registrada.</p>;

  return (
    <ol className="space-y-4 border-l border-border pl-4">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-teal" />
          <p className="text-sm font-medium text-navy">{ACTION_LABELS[e.action] ?? e.action}</p>
          <p className="text-xs text-slate-500">
            {e.actor?.name ?? "Sistema"} · {formatDateTime(e.createdAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}

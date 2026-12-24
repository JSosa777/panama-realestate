"use client";

import { useActionState, useEffect, useTransition } from "react";
import { CalendarPlus, Check } from "lucide-react";
import {
  assignRepresentative,
  confirmAttendance,
  recordCppDelivery,
  scheduleNotaryAppointment,
  setOriginalStatus,
  type ClosingActionResult,
} from "@/actions/closing";
import { SubmitButton } from "@/components/forms/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import type { RequiredOriginal } from "@/lib/closing";
import { DOCUMENT_TYPE_LABELS } from "@/lib/constants";
import { panamaDay, toPanamaDateTimeInput } from "@/lib/dates";
import { formatDate, formatDateTime } from "@/lib/utils";

export interface ClosingPanelProps {
  transactionId: string;
  isBuyer: boolean;
  isSeller: boolean;
  isAdmin: boolean;
  /** The stage allows recording the CPP and scheduling the signing. */
  canSchedule: boolean;
  canTrackOriginals: boolean;
  finished: boolean;
  cppDeliveredAt: Date | null;
  expectedClosingDate: Date;
  appointment: {
    scheduledAt: Date;
    notaryName: string;
    address: string;
    notes: string | null;
    buyerConfirmedAt: Date | null;
    sellerConfirmedAt: Date | null;
  } | null;
  originals: (RequiredOriginal & { preparedAt: Date | null; verifiedAt: Date | null })[];
  representative: { id: string; name: string } | null;
  /** Only filled in for administrators. */
  administrators: { id: string; name: string }[];
}

export function ClosingPanel(props: ClosingPanelProps) {
  return (
    <div className="space-y-8">
      <ClosingDate {...props} />
      <Appointment {...props} />
      <Originals {...props} />
      <Representative {...props} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-navy">{title}</h3>
      {children}
    </section>
  );
}

function useResultToast(state: ClosingActionResult | undefined, success: string) {
  const { toast } = useToast();
  useEffect(() => {
    if (state?.success) toast({ title: success, variant: "success" });
    if (state?.error) toast({ title: "Error", description: state.error, variant: "error" });
  }, [state, success, toast]);
}

/** Runs a non-form action, reporting only failures (success is visible in the page itself). */
function useAction() {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const run = (action: () => Promise<ClosingActionResult>) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) toast({ title: "Error", description: result.error, variant: "error" });
    });
  return { isPending, run };
}

function ClosingDate({ transactionId, isAdmin, canSchedule, cppDeliveredAt, expectedClosingDate }: ClosingPanelProps) {
  const [state, formAction] = useActionState(recordCppDelivery, undefined);
  useResultToast(state, "Entrega de la CPP registrada");

  return (
    <Section title="Fecha de cierre">
      <div className="rounded-md border border-border p-4">
        <p className="text-sm text-slate-500">{cppDeliveredAt ? "Firmar la escritura a más tardar el" : "Cierre proyectado"}</p>
        <p className="text-2xl font-bold text-navy" data-testid="closing-date">{formatDate(expectedClosingDate)}</p>
        <p className="mt-1 text-xs text-slate-500">
          {cppDeliveredAt
            ? `10 días hábiles después de la entrega de la Carta Promesa de Pago (CPP), el ${formatDate(cppDeliveredAt)}.`
            : "Supone que la Carta Promesa de Pago (CPP) se entrega en su fecha límite. Se recalcula al registrar la entrega."}{" "}
          No cuentan fines de semana ni feriados nacionales.
        </p>
        {cppDeliveredAt && (
          <p className="mt-2 text-sm text-slate-600">
            Con la CPP entregada corresponde pagar los impuestos y acudir a la notaría a firmar la escritura.
          </p>
        )}
      </div>

      {isAdmin && canSchedule && (
        <form action={formAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="transactionId" value={transactionId} />
          <div className="space-y-1.5">
            <Label htmlFor="deliveredOn">Fecha de entrega de la CPP</Label>
            <Input
              key={cppDeliveredAt?.toISOString()}
              id="deliveredOn"
              name="deliveredOn"
              type="date"
              max={panamaDay()}
              defaultValue={cppDeliveredAt ? panamaDay(cppDeliveredAt) : undefined}
              required
            />
          </div>
          <SubmitButton size="sm">{cppDeliveredAt ? "Corregir fecha" : "Registrar entrega"}</SubmitButton>
        </form>
      )}
    </Section>
  );
}

function Appointment(props: ClosingPanelProps) {
  const { transactionId, isBuyer, isSeller, isAdmin, canSchedule, cppDeliveredAt, expectedClosingDate, appointment } = props;
  const [state, formAction] = useActionState(scheduleNotaryAppointment, undefined);
  useResultToast(state, "Cita guardada");
  const { isPending, run } = useAction();

  const needsMyConfirmation =
    appointment && ((isBuyer && !appointment.buyerConfirmedAt) || (isSeller && !appointment.sellerConfirmedAt));
  const isLate = appointment && panamaDay(appointment.scheduledAt) > panamaDay(expectedClosingDate);

  return (
    <Section title="Cita en la notaría">
      {appointment ? (
        <div className="space-y-3 rounded-md border border-border p-4">
          <div>
            <p className="text-lg font-semibold text-navy">{formatDateTime(appointment.scheduledAt)}</p>
            <p className="text-sm text-slate-600">{appointment.notaryName} · {appointment.address}</p>
            {appointment.notes && <p className="mt-1 whitespace-pre-line text-sm text-slate-500">{appointment.notes}</p>}
          </div>
          {isLate && <p className="text-sm text-amber-700">La cita es posterior a la fecha de cierre calculada.</p>}
          <div className="flex flex-wrap gap-2">
            <Badge variant={appointment.buyerConfirmedAt ? "teal" : "amber"}>
              Comprador: {appointment.buyerConfirmedAt ? "confirmado" : "por confirmar"}
            </Badge>
            <Badge variant={appointment.sellerConfirmedAt ? "teal" : "amber"}>
              Vendedor: {appointment.sellerConfirmedAt ? "confirmado" : "por confirmar"}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {canSchedule && needsMyConfirmation && (
              <Button size="sm" disabled={isPending} onClick={() => run(() => confirmAttendance(transactionId, appointment.scheduledAt))}>
                <Check /> Confirmar asistencia
              </Button>
            )}
            <Button size="sm" variant="outline" asChild>
              <a href={`/api/transactions/${transactionId}/cita`}><CalendarPlus /> Agregar a mi calendario</a>
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          {cppDeliveredAt
            ? "Aún no hay cita. Un administrador la programará y te avisaremos."
            : "La cita se programa cuando se entrega la CPP."}
        </p>
      )}

      {isAdmin && canSchedule && cppDeliveredAt && (
        <form
          key={appointment?.scheduledAt.toISOString()}
          action={formAction}
          className="space-y-3 rounded-md border border-border p-4"
        >
          <input type="hidden" name="transactionId" value={transactionId} />
          <p className="text-sm font-medium text-navy">{appointment ? "Reprogramar cita" : "Programar cita"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="scheduledAt">Fecha y hora (Panamá)</Label>
              <Input
                id="scheduledAt"
                name="scheduledAt"
                type="datetime-local"
                defaultValue={appointment ? toPanamaDateTimeInput(appointment.scheduledAt) : undefined}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notaryName">Notaría</Label>
              <Input id="notaryName" name="notaryName" defaultValue={appointment?.notaryName} required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="notaryAddress">Dirección de la notaría</Label>
              <Input id="notaryAddress" name="address" defaultValue={appointment?.address} required />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="notaryNotes">Indicaciones (opcional)</Label>
              <Textarea id="notaryNotes" name="notes" rows={2} defaultValue={appointment?.notes ?? ""} />
            </div>
          </div>
          <SubmitButton size="sm">{appointment ? "Reprogramar" : "Programar cita"}</SubmitButton>
          {appointment && <p className="text-xs text-slate-500">Al reprogramar, ambas partes deben confirmar de nuevo.</p>}
        </form>
      )}
    </Section>
  );
}

function Originals({ transactionId, isBuyer, isSeller, isAdmin, canTrackOriginals, originals }: ClosingPanelProps) {
  const { isPending, run } = useAction();

  return (
    <Section title="Originales para la firma">
      <p className="text-sm text-slate-500">
        Documentos físicos que cada parte lleva a la notaría. Es independiente de las copias digitales del checklist.
      </p>
      <ul className="space-y-2">
        {originals.map((o) => {
          const label = DOCUMENT_TYPE_LABELS[o.type];
          const canPrepare = canTrackOriginals && !o.verifiedAt && (isAdmin || (o.party === "SELLER" ? isSeller : isBuyer));
          return (
            <li key={o.type} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium text-navy">{label}</p>
                <p className="text-xs text-slate-500">Lo lleva el {o.party === "SELLER" ? "vendedor" : "comprador"}</p>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Badge variant={o.verifiedAt ? "teal" : o.preparedAt ? "amber" : "outline"}>
                  {o.verifiedAt ? "Verificado en notaría" : o.preparedAt ? "Listo para llevar" : "Pendiente"}
                </Badge>
                {canPrepare && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    aria-label={`${o.preparedAt ? "Desmarcar" : "Marcar listo"}: ${label}`}
                    onClick={() => run(() => setOriginalStatus(transactionId, o.type, "prepared", !o.preparedAt))}
                  >
                    {o.preparedAt ? "Desmarcar" : "Marcar listo"}
                  </Button>
                )}
                {isAdmin && canTrackOriginals && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    aria-label={`${o.verifiedAt ? "Anular verificación" : "Verificar"}: ${label}`}
                    onClick={() => run(() => setOriginalStatus(transactionId, o.type, "verified", !o.verifiedAt))}
                  >
                    {o.verifiedAt ? "Anular verificación" : "Verificar"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Representative({ transactionId, isAdmin, finished, representative, administrators }: ClosingPanelProps) {
  const [state, formAction] = useActionState(assignRepresentative, undefined);
  useResultToast(state, "Representante asignado");

  return (
    <Section title="Representante de la plataforma">
      <p className="text-sm text-slate-500">
        Conserva la escritura firmada y se encarga del trámite bancario y de su presentación en el Registro Público.
      </p>
      <p className="text-sm font-medium text-navy">{representative?.name ?? "Sin asignar"}</p>
      {isAdmin && !finished && (
        <form action={formAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="transactionId" value={transactionId} />
          <div className="min-w-56 space-y-1.5">
            <Label htmlFor="representativeId">Responsable</Label>
            <Select name="representativeId" defaultValue={representative?.id} required>
              <SelectTrigger id="representativeId"><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>
                {administrators.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <SubmitButton size="sm">Asignar</SubmitButton>
        </form>
      )}
    </Section>
  );
}

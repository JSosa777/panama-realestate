import Link from "next/link";
import { CalendarClock, Clock, MapPin, XCircle } from "lucide-react";
import type { CancellationReason } from "@prisma/client";
import { loadAuthorizedTransaction } from "@/lib/access";
import { ORIGINALS_STATUSES, requiredOriginals, SCHEDULING_STATUSES } from "@/lib/closing";
import { ESCROW_START_STATUSES, isEscrowPending, isPromiseWithheld, type EscrowMilestone } from "@/lib/escrow";
import { timeLeft } from "@/lib/holidays";
import { prisma } from "@/lib/prisma";
import { requiredDocumentTypes } from "@/lib/checklist";
import { availableTransitions, CANCELABLE_STATUSES } from "@/lib/state-machine";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatUSD, formatDate, formatDateTime } from "@/lib/utils";
import { isEmailConfigured } from "@/lib/email";
import { transactionStatusLabel } from "@/lib/constants";
import { StageProgress } from "@/components/transaction/stage-progress";
import { DocumentsPanel } from "@/components/transaction/documents-panel";
import { TasksPanel } from "@/components/transaction/tasks-panel";
import { ContractPanel } from "@/components/transaction/contract-panel";
import { ClosingPanel } from "@/components/transaction/closing-panel";
import { EscrowNotice, EscrowPanel } from "@/components/transaction/escrow-panel";
import { DepositPanel } from "@/components/transaction/deposit-panel";
import { ActivityTimeline } from "@/components/transaction/activity-timeline";
import { StatusActions } from "@/components/transaction/status-actions";
import { InvitationPanel } from "@/components/transaction/invitation-panel";

const TABS = ["documentos", "tareas", "promesa", "escrow", "abono", "cierre", "actividad"];

const MISSED_MILESTONES: Record<CancellationReason, EscrowMilestone | null> = {
  MANUAL: null,
  ESCROW_FUNDS_TIMEOUT: "funds",
  ESCROW_KYC_TIMEOUT: "kyc",
};

export default async function TransactionDetailPage({ params, searchParams }: PageProps<"/dashboard/transacciones/[id]">) {
  const { id } = await params;
  const { tab } = await searchParams;
  const { session, transaction, isBuyer, isSeller, isAdmin, actors } = await loadAuthorizedTransaction(id);

  const requiredTypes = requiredDocumentTypes(transaction);
  const { escrow } = transaction;
  const transitions = isEscrowPending(escrow) ? [] : availableTransitions(transaction.status, actors);
  const missedMilestone = MISSED_MILESTONES[transaction.cancellationReason ?? "MANUAL"];
  const escrowDueAt = escrow?.fundsReceivedAt ? escrow.kycDueAt : escrow?.fundsDueAt;
  const cancelable = (isAdmin || isBuyer || isSeller) && CANCELABLE_STATUSES.includes(transaction.status);
  const canUploadDocs = (isBuyer || isSeller || isAdmin) && transaction.status !== "COUNTERPARTY_PENDING";
  const canEditContract = isBuyer || isSeller || isAdmin;
  const canSchedule = SCHEDULING_STATUSES.includes(transaction.status);
  const appointment = transaction.notaryAppointment;
  const originals = requiredOriginals(transaction).map((o) => {
    const record = transaction.originals.find((r) => r.documentType === o.type);
    return { ...o, preparedAt: record?.preparedAt ?? null, verifiedAt: record?.verifiedAt ?? null };
  });
  const administrators = isAdmin
    ? await prisma.user.findMany({
        where: { role: "ADMIN", status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      })
    : [];
  const pendingInvitation =
    ["CANCELLED", "CLOSED"].includes(transaction.status) || transaction.invitations[0]?.status === "ACCEPTED"
      ? undefined
      : transaction.invitations[0];
  const participants = [transaction.buyer, transaction.seller]
    .filter((u, i, arr) => arr.findIndex((x) => x.id === u.id) === i)
    .map((u) => ({ id: u.id, name: u.name }));

  // Prisma's Decimal is a class instance and cannot cross the Server->Client
  // component boundary as-is; serialize to plain strings before passing down.
  const serializedContracts = transaction.contracts.map((c) => ({
    ...c,
    depositAmount: c.depositAmount.toString(),
    depositPercentage: c.depositPercentage.toString(),
  }));
  const serializedDeposits = transaction.deposits.map((d) => ({
    ...d,
    amount: d.amount.toString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/dashboard/transacciones" className="text-sm text-slate-500 hover:text-navy">
          ← Mis transacciones
        </Link>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Referencia {transaction.reference}</p>
              <h1 className="text-xl font-semibold text-navy flex items-center gap-2 mt-1">
                <MapPin className="h-4 w-4 text-teal" /> {transaction.property.address}
              </h1>
              <p className="text-sm text-slate-500">
                {transaction.property.district}, {transaction.property.province}
              </p>
              {(isAdmin || transaction.property.ownerUserId === session.user.id) && (
                <Link
                  href={`/dashboard/propiedades/${transaction.propertyId}`}
                  className="mt-1 inline-block text-xs text-teal hover:underline"
                >
                  Datos fiscales de la finca (RUC, NIT)
                </Link>
              )}
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-teal">{formatUSD(transaction.purchasePrice.toString())}</p>
              <Badge className="mt-1">{transactionStatusLabel(transaction)}</Badge>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 text-sm border-t border-border pt-4">
            <div><p className="text-slate-400">Comprador</p><p className="font-medium text-navy">{pendingInvitation?.role === "BUYER" ? "Por confirmar" : transaction.buyer.name}</p></div>
            <div><p className="text-slate-400">Vendedor</p><p className="font-medium text-navy">{pendingInvitation?.role === "SELLER" ? "Por confirmar" : transaction.seller.name}</p></div>
            <div><p className="text-slate-400">Abono</p><p className="font-medium text-navy">{formatUSD(transaction.depositAmount.toString())} ({transaction.depositPercentage.toString()}%)</p></div>
            <div><p className="text-slate-400">{transaction.cppDeliveredAt ? "Fecha de cierre" : "Cierre proyectado"}</p><p className="font-medium text-navy">{formatDate(transaction.expectedClosingDate)}</p></div>
          </div>

          <div className="border-t border-border pt-4">
            <StageProgress status={transaction.status} />
          </div>

          <div className="border-t border-border pt-4">
            <StatusActions transactionId={transaction.id} transitions={transitions} cancelable={cancelable} />
          </div>
        </CardContent>
      </Card>

      {pendingInvitation && (
        <InvitationPanel
          transactionId={transaction.id}
          email={pendingInvitation.email}
          role={pendingInvitation.role}
          expiresAt={pendingInvitation.expiresAt}
          emailEnabled={isEmailConfigured}
          expired={pendingInvitation.expiresAt < new Date()}
        />
      )}

      {canSchedule && appointment && (
        <Link
          href="?tab=cierre"
          className="flex items-center gap-3 rounded-md border border-teal/30 bg-teal-light/30 p-4 text-sm text-navy hover:bg-teal-light/50"
        >
          <CalendarClock className="h-5 w-5 flex-shrink-0 text-teal" />
          <span>
            <strong>Firma de escritura:</strong> {formatDateTime(appointment.scheduledAt)} · {appointment.notaryName}
          </span>
        </Link>
      )}

      {missedMilestone && (
        <Link href="?tab=escrow" className="flex items-center gap-3 rounded-md border border-red/30 bg-white p-4 text-sm text-red">
          <XCircle className="h-5 w-5 flex-shrink-0" />
          <strong>{transactionStatusLabel(transaction)}</strong>
        </Link>
      )}
      {escrow && transaction.status === "DEPOSIT_PENDING" && escrowDueAt && (
        <div className="space-y-2">
          <Link
            href="?tab=escrow"
            className="flex items-center gap-3 rounded-md border border-amber/30 bg-white p-4 text-sm text-navy hover:bg-surface"
          >
            <Clock className="h-5 w-5 flex-shrink-0 text-amber" />
            <span>
              <strong>{escrow.fundsReceivedAt ? "KYC pendiente" : "Fondos pendientes"}:</strong> {timeLeft(escrowDueAt)} (vence el{" "}
              {formatDate(escrowDueAt)}). Si vence, la transacción se cancela automáticamente.
            </span>
          </Link>
          <EscrowNotice />
        </div>
      )}

      <Tabs key={String(tab)} defaultValue={TABS.find((t) => t === tab) ?? "documentos"}>
        <TabsList>
          <TabsTrigger value="documentos">Documentos</TabsTrigger>
          <TabsTrigger value="tareas">Tareas</TabsTrigger>
          <TabsTrigger value="promesa">Promesa de compraventa</TabsTrigger>
          <TabsTrigger value="escrow">Escrow</TabsTrigger>
          <TabsTrigger value="abono">Abono</TabsTrigger>
          <TabsTrigger value="cierre">Cierre</TabsTrigger>
          <TabsTrigger value="actividad">Actividad</TabsTrigger>
        </TabsList>

        <TabsContent value="documentos">
          <Card>
            <CardHeader><CardTitle>Checklist documental</CardTitle></CardHeader>
            <CardContent>
              <DocumentsPanel
                transactionId={transaction.id}
                requiredTypes={requiredTypes}
                documents={transaction.documents}
                isAdmin={isAdmin}
                canUpload={canUploadDocs}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tareas">
          <Card>
            <CardHeader><CardTitle>Tareas</CardTitle></CardHeader>
            <CardContent>
              <TasksPanel transactionId={transaction.id} tasks={transaction.tasks} isAdmin={isAdmin} participants={participants} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="promesa">
          <Card>
            <CardHeader><CardTitle>Promesa de compraventa</CardTitle></CardHeader>
            <CardContent>
              <ContractPanel
                transactionId={transaction.id}
                contracts={serializedContracts}
                isAdmin={isAdmin}
                canEdit={canEditContract}
                defaultDepositPercentage={Number(transaction.depositPercentage)}
                defaultDepositAmount={Number(transaction.depositAmount)}
                signedWithheld={isPromiseWithheld(escrow)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="escrow">
          <Card>
            <CardHeader><CardTitle>Escrow con agente fiduciario (simulado)</CardTitle></CardHeader>
            <CardContent>
              <EscrowPanel
                transactionId={transaction.id}
                isAdmin={isAdmin}
                canStart={ESCROW_START_STATUSES.includes(transaction.status)}
                promiseSigned={transaction.status === "CONTRACT_SIGNED"}
                cancelled={transaction.status === "CANCELLED" ? transactionStatusLabel(transaction) : null}
                missed={missedMilestone}
                escrow={
                  escrow && {
                    id: escrow.id,
                    amount: escrow.amount.toString(),
                    signedAt: escrow.signedAt,
                    fundsDueAt: escrow.fundsDueAt,
                    fundsReceivedAt: escrow.fundsReceivedAt,
                    kycDueAt: escrow.kycDueAt,
                    kycCompletedAt: escrow.kycCompletedAt,
                    hasFundsEvidence: !!escrow.fundsEvidenceKey,
                    hasKycEvidence: !!escrow.kycEvidenceKey,
                  }
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="abono">
          <Card>
            <CardHeader><CardTitle>Confirmación de abono</CardTitle></CardHeader>
            <CardContent>
              <DepositPanel
                transactionId={transaction.id}
                deposits={serializedDeposits}
                depositAmount={Number(transaction.depositAmount)}
                canReport={isBuyer}
                usesEscrow={!!escrow}
                isAdmin={isAdmin}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cierre">
          <Card>
            <CardHeader><CardTitle>Cierre y firma de escritura</CardTitle></CardHeader>
            <CardContent>
              <ClosingPanel
                transactionId={transaction.id}
                isBuyer={isBuyer}
                isSeller={isSeller}
                isAdmin={isAdmin}
                canSchedule={canSchedule}
                canTrackOriginals={ORIGINALS_STATUSES.includes(transaction.status)}
                finished={transaction.status === "CLOSED" || transaction.status === "CANCELLED"}
                cppDeliveredAt={transaction.cppDeliveredAt}
                expectedClosingDate={transaction.expectedClosingDate}
                appointment={appointment}
                originals={originals}
                representative={transaction.representative}
                administrators={administrators}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="actividad">
          <Card>
            <CardHeader><CardTitle>Historial de actividad</CardTitle></CardHeader>
            <CardContent>
              <ActivityTimeline events={transaction.auditEvents} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

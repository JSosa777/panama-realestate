import Link from "next/link";
import { MapPin } from "lucide-react";
import { loadAuthorizedTransaction } from "@/lib/access";
import { requiredDocumentTypes } from "@/lib/checklist";
import { availableTransitions, CANCELABLE_STATUSES } from "@/lib/state-machine";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatUSD, formatDate } from "@/lib/utils";
import { isEmailConfigured } from "@/lib/email";
import { TRANSACTION_STATUS_LABELS } from "@/lib/constants";
import { StageProgress } from "@/components/transaction/stage-progress";
import { DocumentsPanel } from "@/components/transaction/documents-panel";
import { TasksPanel } from "@/components/transaction/tasks-panel";
import { ContractPanel } from "@/components/transaction/contract-panel";
import { DepositPanel } from "@/components/transaction/deposit-panel";
import { ActivityTimeline } from "@/components/transaction/activity-timeline";
import { StatusActions } from "@/components/transaction/status-actions";
import { InvitationPanel } from "@/components/transaction/invitation-panel";

export default async function TransactionDetailPage({ params }: PageProps<"/dashboard/transacciones/[id]">) {
  const { id } = await params;
  const { transaction, isBuyer, isSeller, isAdmin, actors } = await loadAuthorizedTransaction(id);

  const requiredTypes = requiredDocumentTypes(transaction);
  const transitions = availableTransitions(transaction.status, actors);
  const cancelable = (isAdmin || isBuyer || isSeller) && CANCELABLE_STATUSES.includes(transaction.status);
  const canUploadDocs = (isBuyer || isSeller || isAdmin) && transaction.status !== "COUNTERPARTY_PENDING";
  const canEditContract = isBuyer || isSeller || isAdmin;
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
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-teal">{formatUSD(transaction.purchasePrice.toString())}</p>
              <Badge className="mt-1">{TRANSACTION_STATUS_LABELS[transaction.status]}</Badge>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4 text-sm border-t border-border pt-4">
            <div><p className="text-slate-400">Comprador</p><p className="font-medium text-navy">{pendingInvitation?.role === "BUYER" ? "Por confirmar" : transaction.buyer.name}</p></div>
            <div><p className="text-slate-400">Vendedor</p><p className="font-medium text-navy">{pendingInvitation?.role === "SELLER" ? "Por confirmar" : transaction.seller.name}</p></div>
            <div><p className="text-slate-400">Abono</p><p className="font-medium text-navy">{formatUSD(transaction.depositAmount.toString())} ({transaction.depositPercentage.toString()}%)</p></div>
            <div><p className="text-slate-400">Cierre estimado</p><p className="font-medium text-navy">{formatDate(transaction.expectedClosingDate)}</p></div>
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

      <Tabs defaultValue="documentos">
        <TabsList>
          <TabsTrigger value="documentos">Documentos</TabsTrigger>
          <TabsTrigger value="tareas">Tareas</TabsTrigger>
          <TabsTrigger value="promesa">Promesa de compraventa</TabsTrigger>
          <TabsTrigger value="abono">Abono</TabsTrigger>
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
                isAdmin={isAdmin}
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

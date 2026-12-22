import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { formatUSD } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AcceptButton } from "./accept-button";

export default async function InvitationPage({ params }: PageProps<"/invitaciones/[token]">) {
  const { token } = await params;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const invitation = await prisma.transactionInvitation.findUnique({
    where: { tokenHash },
    include: { transaction: { include: { property: true, buyer: true, seller: true } } },
  });

  if (!invitation) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-navy">Invitación no encontrada</h1>
        <p className="mt-2 text-slate-500">El enlace puede ser inválido.</p>
      </div>
    );
  }

  const expired = invitation.expiresAt < new Date();
  const { transaction } = invitation;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Invitación a transacción inmobiliaria</CardTitle>
          <CardDescription>Referencia {transaction.reference}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Te han invitado a participar como <strong>{invitation.role === "BUYER" ? "comprador" : "vendedor"}</strong> en
            una transacción sobre la propiedad en {transaction.property.address}, {transaction.property.district}.
          </p>
          <p className="text-2xl font-bold text-teal">{formatUSD(transaction.purchasePrice.toString())}</p>

          {invitation.status !== "PENDING" ? (
            <p className="text-sm text-amber-700">Esta invitación ya fue utilizada o ya no está disponible.</p>
          ) : expired ? (
            <p className="text-sm text-red">Esta invitación ha expirado. Solicita una nueva a la otra parte.</p>
          ) : (
            <>
              <p className="text-xs text-slate-400">
                Inicia sesión o regístrate con el correo {invitation.email} para continuar.
              </p>
              <AcceptButton token={token} />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { appUrl } from "@/lib/app-url";
import { sendEmailSafe } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

/** Emails an invitation link. Returns whether it was handed to the email provider. */
export async function sendInvitationEmail(params: {
  inviterId: string;
  inviterName: string;
  to: string;
  role: "BUYER" | "SELLER";
  reference: string;
  token: string;
}): Promise<boolean> {
  // Recipients are arbitrary addresses, so cap how many one account can mail. The
  // shareable link keeps working past the limit.
  if (!rateLimit(`invite-email:${params.inviterId}`, 10, 60 * 60 * 1000).allowed) return false;

  return sendEmailSafe({
    to: params.to,
    subject: `Invitación a transacción inmobiliaria ${params.reference}`,
    body: `Hola,\n\n${params.inviterName} te invitó a participar en una transacción inmobiliaria privada (referencia ${params.reference}) como ${params.role === "BUYER" ? "comprador" : "vendedor"}.\n\nInicia sesión o regístrate con este correo (${params.to}) para aceptarla. El enlace es de un solo uso y vence en 7 días. Si no esperabas esta invitación, ignora este mensaje.`,
    action: { label: "Ver invitación", url: appUrl(`/invitaciones/${params.token}`) },
  });
}

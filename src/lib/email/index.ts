import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  /** Optional call to action, shown as a button in HTML and as a plain URL in text. */
  action?: { label: string; url: string };
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

const SEND_TIMEOUT_MS = 8_000;

function textBody({ body, action }: EmailMessage) {
  return action ? `${body}\n\n${action.label}: ${action.url}` : body;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Bodies include user-supplied names, so everything interpolated is escaped. */
function htmlBody({ body, action }: EmailMessage) {
  const paragraphs = body
    .split("\n\n")
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="background:#0d1f3c;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">${escapeHtml(action.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="es"><body style="font-family:sans-serif;color:#334155;max-width:560px;margin:0 auto;padding:24px"><h1 style="font-size:18px;color:#0d1f3c">Panamá Inmuebles</h1>${paragraphs}${button}</body></html>`;
}

class ResendEmailProvider implements EmailProvider {
  private readonly client: Resend;

  constructor(apiKey: string) {
    this.client = new Resend(apiKey);
  }

  async send(message: EmailMessage): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Tiempo de espera agotado")), SEND_TIMEOUT_MS);
    });
    try {
      // The SDK reports API failures through `error` instead of throwing.
      const { error } = await Promise.race([
        this.client.emails.send({
          // Resend's shared test sender only delivers to the Resend account owner.
          from: process.env.EMAIL_FROM || "Panamá Inmuebles <onboarding@resend.dev>",
          to: message.to,
          subject: message.subject.replace(/[\r\n]+/g, " "),
          text: textBody(message),
          html: htmlBody(message),
        }),
        timeout,
      ]);
      if (error) throw new Error(`${error.name}: ${error.message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Development provider: logs emails instead of sending them. */
class ConsoleEmailProvider implements EmailProvider {
  async send(message: EmailMessage): Promise<void> {
    // Bodies carry single-use invitation tokens, so they must not reach production logs.
    if (process.env.NODE_ENV === "production") {
      console.warn("[EMAIL] Sin proveedor de correo configurado; mensaje no enviado.");
      return;
    }
    console.log("─── [EMAIL:DEV] ───────────────────────────");
    console.log(`Para: ${message.to}`);
    console.log(`Asunto: ${message.subject}`);
    console.log(textBody(message));
    console.log("────────────────────────────────────────────");
  }
}

/** False when messages are only logged. */
export const isEmailConfigured = !!process.env.RESEND_API_KEY;

export const emailProvider: EmailProvider = process.env.RESEND_API_KEY
  ? new ResendEmailProvider(process.env.RESEND_API_KEY)
  : new ConsoleEmailProvider();

/** Demo and test accounts use reserved domains; mailing them would only cause bounces. */
function isDeliverable(address: string) {
  return !/[@.](local|test|example|invalid|localhost)$/i.test(address);
}

/**
 * Never throws: email is a supplement to in-app notifications and the shareable invitation
 * link. Returns true only if a real provider accepted the message.
 */
export async function sendEmailSafe(message: EmailMessage): Promise<boolean> {
  if (isEmailConfigured && !isDeliverable(message.to)) return false;
  try {
    await emailProvider.send(message);
    return isEmailConfigured;
  } catch (err) {
    console.error("Error enviando correo (no crítico):", err instanceof Error ? err.message : err);
    return false;
  }
}

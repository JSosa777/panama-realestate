export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

/**
 * Local test provider: logs emails instead of sending them. Email delivery is never
 * required for the app to start or for any flow to complete — status changes also
 * produce an in-app Notification, and inviters get a shareable link in the UI.
 */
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
    console.log(message.body);
    console.log("────────────────────────────────────────────");
  }
}

export const emailProvider: EmailProvider = new ConsoleEmailProvider();

export async function sendEmailSafe(message: EmailMessage) {
  try {
    await emailProvider.send(message);
  } catch (err) {
    console.error("Error enviando correo (no crítico):", err);
  }
}

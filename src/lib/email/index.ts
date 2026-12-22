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
 * required for the app to start or for any flow to complete — invitations and status
 * changes always also produce an in-app Notification record.
 */
class ConsoleEmailProvider implements EmailProvider {
  async send(message: EmailMessage): Promise<void> {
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

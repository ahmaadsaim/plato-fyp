import nodemailer, { type Transporter } from "nodemailer";
import { sendFromStore } from "@/lib/integrations/mail";

/**
 * Sends email through any SMTP service (Gmail, Brevo, Mailgun, Resend, ...). Set in the environment:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS   the service's details
 *   MAIL_FROM                                    the sender, e.g. Plato <orders@yourdomain.com>
 * Without them nothing is sent (the order still works) and the email is only noted in the server log.
 */
export interface Mail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

const globalForMail = globalThis as unknown as { __platoMailer?: Transporter };

function transporter() {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  return (globalForMail.__platoMailer ??= nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  }));
}

/**
 * Never throws: a failed email must not fail an order. Returns whether it was handed to a mail service.
 * With `store`, the restaurant's own connected address is tried first, then the platform's SMTP.
 */
export async function sendMail(mail: Mail, store?: { id: string; name: string }): Promise<boolean> {
  if (store) {
    try {
      if (await sendFromStore(store.id, store.name, mail)) return true;
    } catch (error) {
      console.error("[mail] the store's own account failed, using the platform's:", (error as Error).message);
    }
  }
  const smtp = transporter();
  if (!smtp) {
    console.info(`[mail] SMTP is not set up, so no email was sent to ${mail.to}: "${mail.subject}"`);
    return false;
  }
  try {
    await smtp.sendMail({ from: process.env.MAIL_FROM?.trim() || process.env.SMTP_USER, ...mail });
    return true;
  } catch (error) {
    console.error("[mail] could not send:", (error as Error).message);
    return false;
  }
}

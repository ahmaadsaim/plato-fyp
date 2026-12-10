import nodemailer from "nodemailer";
import { OAuth2Client } from "google-auth-library";
import { pool } from "@/lib/db";
import { decryptJson, encryptJson } from "@/lib/crypto";

/** A store's own email sender: its Gmail (one-click Google sign-in) or any address through SMTP. */
export type MailSecret =
  | { provider: "gmail"; refreshToken: string }
  | { provider: "smtp"; host: string; port: number; user: string; pass: string };

export interface MailConnection {
  provider: "gmail" | "smtp";
  fromEmail: string;
  lastError: string | null;
  lastSentAt: string | null;
  connectedAt: string;
}

export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export async function getMailConnection(tenantId: string): Promise<MailConnection | null> {
  const { rows } = await pool.query("SELECT provider, from_email, last_error, last_sent_at, connected_at FROM tenant_mail_connections WHERE tenant_id = $1", [tenantId]);
  const row = rows[0];
  return row ? { provider: row.provider, fromEmail: row.from_email, lastError: row.last_error, lastSentAt: row.last_sent_at?.toISOString() ?? null, connectedAt: row.connected_at.toISOString() } : null;
}

export async function saveMailConnection(tenantId: string, fromEmail: string, secret: MailSecret) {
  await pool.query(
    `INSERT INTO tenant_mail_connections (tenant_id, provider, from_email, secret_enc) VALUES ($1, $2, $3, $4)
     ON CONFLICT (tenant_id) DO UPDATE SET provider = $2, from_email = $3, secret_enc = $4, last_error = NULL, connected_at = NOW()`,
    [tenantId, secret.provider, fromEmail, encryptJson(secret)]
  );
}

export async function removeMailConnection(tenantId: string) {
  const { rows } = await pool.query("DELETE FROM tenant_mail_connections WHERE tenant_id = $1 RETURNING secret_enc", [tenantId]);
  if (!rows[0]) return;
  try {
    const secret = decryptJson<MailSecret>(rows[0].secret_enc);
    // Take back the permission we were given on the Google side.
    if (secret.provider === "gmail") await new OAuth2Client().revokeToken(secret.refreshToken);
  } catch {}
}

export function googleClient(redirectUri?: string) {
  return new OAuth2Client(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, redirectUri);
}

/** Checks the login works without sending anything. */
export async function verifySmtp(secret: Extract<MailSecret, { provider: "smtp" }>) {
  await smtpTransport(secret).verify();
}

const smtpTransport = (s: Extract<MailSecret, { provider: "smtp" }>) =>
  nodemailer.createTransport({ host: s.host, port: s.port, secure: s.port === 465, auth: { user: s.user, pass: s.pass }, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });

export interface Outgoing {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Sends through the store's own account. Throws when it cannot, so the caller can fall back. */
export async function sendFromStore(tenantId: string, storeName: string, mail: Outgoing): Promise<boolean> {
  const { rows } = await pool.query("SELECT from_email, secret_enc FROM tenant_mail_connections WHERE tenant_id = $1", [tenantId]);
  if (!rows[0]) return false;
  const secret = decryptJson<MailSecret>(rows[0].secret_enc);
  const from = { name: storeName, address: rows[0].from_email as string };
  try {
    if (secret.provider === "smtp") {
      await smtpTransport(secret).sendMail({ from, ...mail });
    } else {
      const client = googleClient();
      client.setCredentials({ refresh_token: secret.refreshToken });
      const { token } = await client.getAccessToken();
      // Build the raw message, then hand it to Gmail's send endpoint.
      const built = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail({ from, ...mail });
      const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw: (built.message as Buffer).toString("base64url") }),
      });
      if (!response.ok) {
        // Google says why in its reply (for example that the Gmail API is switched off for the project).
        const reason = await response.json().then((body) => String(body?.error?.message ?? "")).catch(() => "");
        throw new Error(`Gmail refused the message (${response.status}${reason ? `: ${reason.slice(0, 200)}` : ""}).`);
      }
    }
    await pool.query("UPDATE tenant_mail_connections SET last_sent_at = NOW(), last_error = NULL WHERE tenant_id = $1", [tenantId]);
    return true;
  } catch (error) {
    await pool.query("UPDATE tenant_mail_connections SET last_error = $2 WHERE tenant_id = $1", [tenantId, (error as Error).message.slice(0, 300)]);
    throw error;
  }
}

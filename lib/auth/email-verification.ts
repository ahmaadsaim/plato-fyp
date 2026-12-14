import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { pool } from "@/lib/db";
import { sendMail } from "@/lib/mail";

/**
 * Email sign up is proven with a six-digit code. The browser holds only a random ticket (httpOnly cookie)
 * that points at the code row; the database holds hashes of both. The code itself is never logged,
 * except that in development, when no SMTP service is set up, it is printed so the flow can be tested.
 */

export const CODE_LENGTH = 6;
export const CODE_TTL_MINUTES = 10;
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_CODE_ATTEMPTS = 5;
const SENDS_PER_EMAIL_PER_HOUR = 5;
const SENDS_PER_IP_PER_HOUR = 15;

const VERIFY_COOKIE = "plato_email_verify";
const VERIFY_COOKIE_MAX_AGE = 60 * 60;

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hashCode(salt: string, code: string) {
  return sha256(`${salt}:${code}`);
}

async function clientIp() {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerStore.get("x-real-ip")?.trim() || "unknown";
}

async function setTicketCookie(ticket: string) {
  const cookieStore = await cookies();
  cookieStore.set(VERIFY_COOKIE, ticket, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: VERIFY_COOKIE_MAX_AGE,
  });
}

export async function clearVerificationTicket() {
  const cookieStore = await cookies();
  cookieStore.delete(VERIFY_COOKIE);
}

async function readTicketHash() {
  const cookieStore = await cookies();
  const ticket = cookieStore.get(VERIFY_COOKIE)?.value;
  return ticket ? sha256(ticket) : null;
}

function codeEmail(name: string, code: string) {
  const greeting = name ? `Hi ${name},` : "Hi,";
  const text = [
    greeting,
    "",
    `Your Plato verification code is ${code}.`,
    `It expires in ${CODE_TTL_MINUTES} minutes. If you didn't try to create a Plato account, you can ignore this email.`,
  ].join("\n");
  const escapedName = name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<!doctype html><html><body style="margin:0;background:#0b0d08;padding:32px 16px;font-family:Inter,Segoe UI,Arial,sans-serif">
  <table role="presentation" width="100%" style="max-width:440px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px">
    <tr><td>
      <p style="margin:0 0 4px;font-size:22px;font-weight:700;color:#18181b">Plato</p>
      <p style="margin:0 0 24px;font-size:14px;color:#52525b">${escapedName ? `Hi ${escapedName}, h` : "H"}ere is your code to finish creating your account.</p>
      <p style="margin:0 0 24px;font-size:34px;letter-spacing:10px;font-weight:700;color:#18181b;background:#f4f4f5;border-radius:14px;padding:16px 0;text-align:center;border-bottom:4px solid #a3e635">${code}</p>
      <p style="margin:0;font-size:13px;line-height:20px;color:#71717a">It expires in ${CODE_TTL_MINUTES} minutes. If you didn't try to create a Plato account, you can ignore this email.</p>
    </td></tr>
  </table></body></html>`;
  return { subject: "Your Plato verification code", text, html };
}

export type IssueResult =
  | { status: "sent" }
  /** A code went out moments ago: the screen opens on that one instead of sending another. */
  | { status: "cooldown" }
  | { status: "rate_limited" }
  | { status: "send_failed" };

/**
 * Sends a fresh code to the user (replacing any earlier one) and points this browser's ticket at it.
 * Within the resend cooldown no email goes out: the existing code stays valid and only the ticket moves.
 */
export async function issueVerificationCode(user: { id: string; name: string; email: string }): Promise<IssueResult> {
  const email = user.email.toLowerCase();
  const ip = await clientIp();
  const ticket = randomBytes(32).toString("base64url");

  const recent = await pool.query<{ id: string }>(
    `UPDATE email_verification_codes SET ticket_hash = $2
     WHERE id = (
       SELECT id FROM email_verification_codes
       WHERE user_id = $1 AND consumed_at IS NULL AND expires_at > NOW()
         AND attempts < $3 AND sent_at > NOW() - make_interval(secs => $4)
       ORDER BY sent_at DESC LIMIT 1
     )
     RETURNING id`,
    [user.id, sha256(ticket), MAX_CODE_ATTEMPTS, RESEND_COOLDOWN_SECONDS]
  );
  if (recent.rows[0]) {
    await setTicketCookie(ticket);
    return { status: "cooldown" };
  }

  const limits = await pool.query<{ by_email: number; by_ip: number }>(
    `SELECT
       COUNT(*) FILTER (WHERE email = $1)::int AS by_email,
       COUNT(*) FILTER (WHERE ip = $2)::int AS by_ip
     FROM email_code_sends
     WHERE sent_at > NOW() - INTERVAL '1 hour' AND (email = $1 OR ip = $2)`,
    [email, ip]
  );
  const { by_email, by_ip } = limits.rows[0] ?? { by_email: 0, by_ip: 0 };
  if (by_email >= SENDS_PER_EMAIL_PER_HOUR || by_ip >= SENDS_PER_IP_PER_HOUR) {
    return { status: "rate_limited" };
  }

  const code = randomInt(0, 10 ** CODE_LENGTH).toString().padStart(CODE_LENGTH, "0");
  const salt = randomBytes(16).toString("hex");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM email_verification_codes WHERE user_id = $1 AND consumed_at IS NULL", [user.id]);
    await client.query(
      `INSERT INTO email_verification_codes (user_id, ticket_hash, code_salt, code_hash, expires_at)
       VALUES ($1, $2, $3, $4, NOW() + make_interval(mins => $5))`,
      [user.id, sha256(ticket), salt, hashCode(salt, code), CODE_TTL_MINUTES]
    );
    await client.query("INSERT INTO email_code_sends (email, ip) VALUES ($1, $2)", [email, ip]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
  await setTicketCookie(ticket);

  const sent = await sendMail({ to: email, ...codeEmail(user.name, code) });
  if (!sent && process.env.NODE_ENV !== "production") {
    // Development only, so the flow can be tried without an SMTP service.
    console.info(`[email-verification] DEV ONLY: the code for ${email} is ${code}`);
    return { status: "sent" };
  }
  return sent ? { status: "sent" } : { status: "send_failed" };
}

export interface PendingVerification {
  userId: string;
  name: string;
  email: string;
  /** Seconds until another code may be requested. */
  resendInSeconds: number;
  expired: boolean;
  attemptsLeft: number;
}

/** The sign up waiting on this browser's code screen, or null if there is none (or it is already done). */
export async function getPendingVerification(): Promise<PendingVerification | null> {
  const ticketHash = await readTicketHash();
  if (!ticketHash) return null;
  try {
    const result = await pool.query<{
      user_id: string;
      name: string;
      email: string;
      resend_in: number;
      expired: boolean;
      attempts: number;
    }>(
      `SELECT c.user_id, u.name, u.email, c.attempts,
              GREATEST(0, CEIL(EXTRACT(EPOCH FROM (c.sent_at + make_interval(secs => $2) - NOW()))))::int AS resend_in,
              (c.expires_at <= NOW()) AS expired
       FROM email_verification_codes c
       JOIN users u ON u.id = c.user_id
       WHERE c.ticket_hash = $1 AND c.consumed_at IS NULL AND u.email_verified_at IS NULL`,
      [ticketHash, RESEND_COOLDOWN_SECONDS]
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      userId: row.user_id,
      name: row.name,
      email: row.email,
      resendInSeconds: row.resend_in,
      expired: row.expired,
      attemptsLeft: Math.max(0, MAX_CODE_ATTEMPTS - row.attempts),
    };
  } catch (error) {
    console.error("[email-verification] could not read the pending verification:", (error as Error).message);
    return null;
  }
}

export type CheckResult =
  | { ok: true; user: { id: string; name: string; email: string } }
  | { ok: false; reason: "missing" | "expired" | "locked" | "wrong"; attemptsLeft?: number };

/** Checks a submitted code against this browser's ticket. On success the user's email is marked verified. */
export async function checkVerificationCode(code: string): Promise<CheckResult> {
  const ticketHash = await readTicketHash();
  if (!ticketHash) return { ok: false, reason: "missing" };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{
      id: string;
      user_id: string;
      code_salt: string;
      code_hash: string;
      attempts: number;
      expired: boolean;
    }>(
      `SELECT id, user_id, code_salt, code_hash, attempts, (expires_at <= NOW()) AS expired
       FROM email_verification_codes
       WHERE ticket_hash = $1 AND consumed_at IS NULL
       FOR UPDATE`,
      [ticketHash]
    );
    const row = result.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "missing" };
    }
    if (row.expired) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "expired" };
    }
    if (row.attempts >= MAX_CODE_ATTEMPTS) {
      await client.query("ROLLBACK");
      return { ok: false, reason: "locked" };
    }

    const expected = Buffer.from(row.code_hash, "hex");
    const received = Buffer.from(hashCode(row.code_salt, code), "hex");
    if (!timingSafeEqual(expected, received)) {
      await client.query("UPDATE email_verification_codes SET attempts = attempts + 1 WHERE id = $1", [row.id]);
      await client.query("COMMIT");
      const attemptsLeft = Math.max(0, MAX_CODE_ATTEMPTS - row.attempts - 1);
      return attemptsLeft === 0 ? { ok: false, reason: "locked" } : { ok: false, reason: "wrong", attemptsLeft };
    }

    await client.query("UPDATE email_verification_codes SET consumed_at = NOW() WHERE id = $1", [row.id]);
    await client.query(
      "DELETE FROM email_verification_codes WHERE user_id = $1 AND id <> $2 AND consumed_at IS NULL",
      [row.user_id, row.id]
    );
    const user = await client.query<{ id: string; name: string; email: string }>(
      `UPDATE users SET email_verified_at = COALESCE(email_verified_at, NOW())
       WHERE id = $1 RETURNING id, name, email`,
      [row.user_id]
    );
    await client.query("COMMIT");
    if (!user.rows[0]) return { ok: false, reason: "missing" };
    return { ok: true, user: user.rows[0] };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

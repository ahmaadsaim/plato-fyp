"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { pool } from "@/lib/db";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { clearGoogleRegistrationTicket, getGoogleRegistrationProfile } from "@/lib/auth/google-registration";
import { keepProcessingVisible } from "@/lib/processing";
import {
  CODE_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  checkVerificationCode,
  clearVerificationTicket,
  getPendingVerification,
  issueVerificationCode,
  type IssueResult,
} from "@/lib/auth/email-verification";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthState {
  error?: string;
}

// ─── Signup ───────────────────────────────────────────────────────────────────

export async function signupAction(
  _prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const processingStartedAt = Date.now();
  const name = (formData.get("name") as string)?.trim();
  const googleProfile = await getGoogleRegistrationProfile();

  if (googleProfile) {
    if (!name || name.length < 2 || name.length > 80) {
      return { error: "Name must be between 2 and 80 characters." };
    }

    try {
      const created = await pool.query<{ id: string; name: string; email: string }>(
        `INSERT INTO users (name, email, password_hash, google_sub, email_verified_at)
         VALUES ($1, $2, NULL, $3, NOW())
         ON CONFLICT DO NOTHING
         RETURNING id, name, email`,
        [name, googleProfile.email, googleProfile.subject]
      );
      let user = created.rows[0];

      if (!user) {
        const sameGoogleAccount = await pool.query<{ id: string; name: string; email: string }>(
          "SELECT id, name, email FROM users WHERE google_sub = $1",
          [googleProfile.subject]
        );
        user = sameGoogleAccount.rows[0];
      }

      if (!user) {
        const linkedAccount = await pool.query<{ id: string; name: string; email: string }>(
          // Google proved the inbox. A password set by an email sign up that was never verified
          // could belong to anyone, so it is dropped.
          `UPDATE users SET google_sub = $1,
             password_hash = CASE WHEN email_verified_at IS NULL THEN NULL ELSE password_hash END,
             email_verified_at = COALESCE(email_verified_at, NOW())
           WHERE email = $2 AND google_sub IS NULL
           RETURNING id, name, email`,
          [googleProfile.subject, googleProfile.email]
        );
        user = linkedAccount.rows[0];
      }

      if (!user) {
        await clearGoogleRegistrationTicket();
        redirect(`/login?error=account_exists&email=${encodeURIComponent(googleProfile.email)}`);
      }

      await clearGoogleRegistrationTicket();
      await createSession({ ...user, provider: "google" });
      revalidatePath("/");
      await keepProcessingVisible(processingStartedAt);
      redirect("/dashboard");
    } catch (error) {
      if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
        throw error;
      }
      console.error("[signupAction] Google account creation failed:", error);
      return { error: "We couldn't create your account. Please try again." };
    }
  }

  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!name || !email || !password) {
    return { error: "Please fill in all fields." };
  }

  if (name.length < 2 || name.length > 80) {
    return { error: "Name must be between 2 and 80 characters." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    const passwordHash = await hashPassword(password);
    // A new account starts unverified. An earlier sign up with this email that never entered its code
    // can't be used by anyone yet, so it is taken over: whoever proves the inbox owns the account.
    const result = await pool.query<{ id: string; name: string; email: string }>(
      `INSERT INTO users (name, email, password_hash, email_verified_at) VALUES ($1, $2, $3, NULL)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
         WHERE users.email_verified_at IS NULL AND users.google_sub IS NULL
       RETURNING id, name, email`,
      [name, email, passwordHash]
    );
    const newUser = result.rows[0];
    if (!newUser) {
      redirect(`/login?error=account_exists&email=${encodeURIComponent(email)}`);
    }
    const issued = await issueVerificationCode(newUser);
    await keepProcessingVisible(processingStartedAt, 900);
    redirect(verifyPath(issued));
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error("[signupAction] Account creation failed:", error);
    return { error: "We couldn't create your account. Please try again." };
  }
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function loginAction(
  _prevState: AuthState | null,
  formData: FormData
): Promise<AuthState> {
  const processingStartedAt = Date.now();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  try {
    const result = await pool.query<{
      id: string;
      name: string;
      email: string;
      password_hash: string | null;
      verified: boolean;
    }>(
      "SELECT id, name, email, password_hash, (email_verified_at IS NOT NULL) AS verified FROM users WHERE email = $1",
      [email]
    );
    const user = result.rows[0];

    if (!user) {
      return { error: "Invalid email or password." };
    }

    const isValid = user.password_hash
      ? await verifyPassword(password, user.password_hash)
      : false;
    if (!isValid) {
      return { error: "Invalid email or password." };
    }

    if (!user.verified) {
      // Right password, but the email was never confirmed: back to the code screen.
      const issued = await issueVerificationCode(user);
      redirect(verifyPath(issued, "login"));
    }

    await createSession({ id: user.id, name: user.name, email: user.email });
    revalidatePath("/");
    await keepProcessingVisible(processingStartedAt);
    redirect("/dashboard");
  } catch (error) {
    // If NEXT_REDIRECT was thrown, rethrow it
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }

    console.error("[loginAction] Sign-in failed:", error);
    return { error: "Sign-in is temporarily unavailable. Please try again shortly." };
  }
}

// ─── Email verification ───────────────────────────────────────────────────────

function verifyPath(issued: IssueResult, from?: "login") {
  const params = new URLSearchParams();
  if (issued.status === "rate_limited") params.set("notice", "rate_limited");
  if (issued.status === "send_failed") params.set("notice", "send_failed");
  if (from) params.set("from", from);
  const query = params.toString();
  return query ? `/verify-email?${query}` : "/verify-email";
}

export interface VerifyState {
  error?: string;
  /** Set when the code can no longer be used, so the screen asks for a new one. */
  needsNewCode?: boolean;
}

export async function verifyEmailAction(
  _prevState: VerifyState | null,
  formData: FormData
): Promise<VerifyState> {
  const processingStartedAt = Date.now();
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== CODE_LENGTH) {
    return { error: `Enter the ${CODE_LENGTH}-digit code from the email.` };
  }

  try {
    const result = await checkVerificationCode(code);
    if (!result.ok) {
      switch (result.reason) {
        case "missing":
          return { error: "This sign up has expired. Start again to get a new code.", needsNewCode: true };
        case "expired":
          return { error: "That code has expired. Send a new one to continue.", needsNewCode: true };
        case "locked":
          return { error: "Too many wrong tries. Send a new code to continue.", needsNewCode: true };
        case "wrong":
          return {
            error: `That code isn't right. ${result.attemptsLeft} ${result.attemptsLeft === 1 ? "try" : "tries"} left.`,
          };
      }
    }
    await clearVerificationTicket();
    await createSession({ ...result.user, provider: "email" });
    revalidatePath("/");
    await keepProcessingVisible(processingStartedAt);
    redirect("/dashboard");
  } catch (error) {
    if ((error as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) {
      throw error;
    }
    console.error("[verifyEmailAction] Verification failed:", (error as Error).message);
    return { error: "We couldn't check the code right now. Please try again." };
  }
}

export interface ResendState {
  error?: string;
  notice?: string;
  /** Seconds until the next resend is allowed. */
  resendInSeconds?: number;
  /** Bumped on every successful resend so the screen can reset its boxes and timer. */
  sentAt?: number;
}

export async function resendVerificationCodeAction(): Promise<ResendState> {
  try {
    const pending = await getPendingVerification();
    if (!pending) {
      return { error: "This sign up has expired. Start again to get a new code." };
    }
    if (pending.resendInSeconds > 0 && !pending.expired && pending.attemptsLeft > 0) {
      return { resendInSeconds: pending.resendInSeconds };
    }
    const issued = await issueVerificationCode({ id: pending.userId, name: pending.name, email: pending.email });
    switch (issued.status) {
      case "rate_limited":
        return { error: "Too many codes requested. Wait a while, then try again." };
      case "send_failed":
        return {
          error: "We couldn't send the email. Try again in a minute.",
          resendInSeconds: RESEND_COOLDOWN_SECONDS,
        };
      default:
        return { notice: `A new code is on its way to ${pending.email}.`, resendInSeconds: RESEND_COOLDOWN_SECONDS, sentAt: Date.now() };
    }
  } catch (error) {
    console.error("[resendVerificationCodeAction] Resend failed:", (error as Error).message);
    return { error: "We couldn't send a new code right now. Please try again." };
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logoutAction() {
  const processingStartedAt = Date.now();
  await destroySession();
  revalidatePath("/");
  await keepProcessingVisible(processingStartedAt);
  redirect("/");
}

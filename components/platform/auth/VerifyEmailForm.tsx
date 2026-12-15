"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent } from "react";
import Link from "next/link";
import { MailCheck, RotateCw } from "lucide-react";
import {
  resendVerificationCodeAction,
  verifyEmailAction,
  type ResendState,
  type VerifyState,
} from "@/app/actions/auth";
import { AuthCard } from "./AuthCard";
import { AuthSubmitButton } from "./AuthSubmitButton";

const LENGTH = 6;
const EMPTY = Array.from({ length: LENGTH }, () => "");

const NOTICES: Record<string, string> = {
  rate_limited: "Too many codes were requested for this email. Wait a while, then send a new one.",
  send_failed: "We couldn't send the email just now. Use “Send a new code” to try again.",
};

export function VerifyEmailForm({
  email,
  from,
  notice,
  initialResendIn,
  initialNeedsNewCode,
}: {
  email: string;
  from?: "login";
  notice?: string;
  initialResendIn: number;
  initialNeedsNewCode: boolean;
}) {
  const [verifyState, verifyAction, verifying] = useActionState<VerifyState, FormData>(verifyEmailAction, {});
  const [resendState, resendAction, resending] = useActionState<ResendState>(resendVerificationCodeAction, {});
  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [secondsLeft, setSecondsLeft] = useState(initialResendIn);
  const [needsNewCode, setNeedsNewCode] = useState(initialNeedsNewCode);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(
    notice && NOTICES[notice] ? { tone: "error", text: NOTICES[notice] } : null
  );
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Follow each answer from the server as it arrives (adjusting state while rendering, not in an effect).
  const [seenVerify, setSeenVerify] = useState(verifyState);
  if (verifyState !== seenVerify) {
    setSeenVerify(verifyState);
    if (verifyState.error) {
      setMessage({ tone: "error", text: verifyState.error });
      setDigits(EMPTY);
      if (verifyState.needsNewCode) {
        setNeedsNewCode(true);
        setSecondsLeft(0);
      }
    }
  }
  const [seenResend, setSeenResend] = useState(resendState);
  if (resendState !== seenResend) {
    setSeenResend(resendState);
    if (resendState.resendInSeconds !== undefined) setSecondsLeft(resendState.resendInSeconds);
    if (resendState.error) setMessage({ tone: "error", text: resendState.error });
    if (resendState.sentAt) {
      setMessage({ tone: "info", text: resendState.notice ?? "A new code is on its way." });
      setNeedsNewCode(false);
      setDigits(EMPTY);
    }
  }

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setTimeout(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft]);

  // Put the cursor back in the first box whenever the boxes are cleared.
  useEffect(() => {
    if (digits.every((d) => d === "")) inputs.current[0]?.focus();
  }, [digits]);

  const code = digits.join("");
  const locked = verifying || needsNewCode;

  function submit(value: string) {
    if (value.length !== LENGTH || verifying) return;
    setMessage(null);
    const formData = new FormData();
    formData.set("code", value);
    startTransition(() => verifyAction(formData));
  }

  function fill(from: number, text: string) {
    const incoming = text.replace(/\D/g, "").slice(0, LENGTH - from).split("");
    if (incoming.length === 0) return;
    const next = [...digits];
    incoming.forEach((d, i) => (next[from + i] = d));
    setDigits(next);
    const last = Math.min(from + incoming.length, LENGTH - 1);
    inputs.current[last]?.focus();
    if (next.every((d) => d !== "")) submit(next.join(""));
  }

  function onChange(index: number, value: string) {
    if (value === "") {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    const previous = digits[index];
    // Typing into a filled box adds a second character: keep only the new one. Longer values
    // (autofill of the whole code, a pasted code) spread across the boxes from here.
    const typed =
      previous && value.length === 2 ? (value.startsWith(previous) ? value.slice(1) : value.slice(0, 1)) : value;
    fill(index, typed);
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
      } else if (index > 0) {
        next[index - 1] = "";
        inputs.current[index - 1]?.focus();
      }
      setDigits(next);
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < LENGTH - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  function onPaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    fill(index, event.clipboardData.getData("text"));
  }

  const hasError = message?.tone === "error" && !resending;

  return (
    <AuthCard
      labelledBy="verify-title"
      title="Check your email"
      step="Verify your email"
      description={
        from === "login"
          ? "Your email isn't verified yet. Enter the 6-digit code we sent to finish setting up your account."
          : "Enter the 6-digit code we sent to finish creating your account."
      }
    >
      <div className="flex items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-sm">
        <MailCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-lime-400" />
        <p className="min-w-0 text-zinc-300">
          Sent to <span className="break-all font-semibold text-white">{email}</span>
        </p>
      </div>

      <form
        className="space-y-5"
        aria-busy={verifying}
        onSubmit={(event) => {
          event.preventDefault();
          submit(code);
        }}
      >
        <fieldset disabled={locked} className="space-y-3">
          <legend className="mb-3 text-sm font-semibold text-zinc-800">Verification code</legend>
          <div className="flex justify-between gap-2 sm:gap-2.5">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputs.current[index] = el;
                }}
                value={digit}
                onChange={(event) => onChange(index, event.target.value)}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={(event) => onPaste(index, event)}
                onFocus={(event) => event.target.select()}
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                pattern="[0-9]*"
                maxLength={LENGTH}
                aria-label={`Digit ${index + 1} of ${LENGTH}`}
                aria-invalid={hasError || undefined}
                className={`h-14 w-full min-w-0 rounded-xl border bg-zinc-50 text-center font-mono text-2xl font-semibold text-zinc-900 caret-lime-500 outline-none transition hover:border-zinc-300 focus:bg-white focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 sm:h-16 ${
                  hasError
                    ? "border-rose-300 focus:border-rose-400 focus:ring-rose-300/30"
                    : digit
                      ? "border-zinc-900 focus:border-lime-500 focus:ring-lime-400/25"
                      : "border-zinc-200 focus:border-lime-500 focus:ring-lime-400/25"
                }`}
              />
            ))}
          </div>
        </fieldset>

        <p aria-live="polite" className="min-h-0 empty:hidden">
          {message && (
            <span
              role={message.tone === "error" ? "alert" : "status"}
              className={`block rounded-xl border p-3 text-sm ${
                message.tone === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-lime-200 bg-lime-50 text-lime-800"
              }`}
            >
              {message.text}
            </span>
          )}
        </p>

        {!needsNewCode && (
          <AuthSubmitButton pending={verifying} pendingLabel="Checking your code…">
            Verify and continue
          </AuthSubmitButton>
        )}
      </form>

      <form action={resendAction} className="flex flex-col items-center gap-1 text-sm text-zinc-500">
        {secondsLeft > 0 && !needsNewCode ? (
          <p>
            Didn&apos;t get it? You can send a new code in{" "}
            <span className="font-semibold tabular-nums text-zinc-900">
              0:{String(secondsLeft).padStart(2, "0")}
            </span>
          </p>
        ) : (
          <button
            type="submit"
            disabled={resending}
            className={
              needsNewCode
                ? "btn-animate-lime inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 text-[15px] font-bold text-zinc-900 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-400/40 disabled:cursor-wait disabled:bg-lime-300"
                : "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 font-semibold text-zinc-900 underline decoration-lime-400 decoration-2 underline-offset-4 hover:decoration-lime-500 disabled:cursor-wait disabled:opacity-60"
            }
          >
            <RotateCw aria-hidden="true" className={`h-4 w-4 ${resending ? "animate-spin" : ""}`} />
            {resending ? "Sending…" : "Send a new code"}
          </button>
        )}
        <p className="text-xs text-zinc-400">The code expires 10 minutes after it&apos;s sent. Check your spam folder too.</p>
      </form>

      <p className="border-t border-zinc-200 pt-5 text-center text-sm text-zinc-500">
        Wrong email?{" "}
        <Link
          href="/signup"
          className="font-semibold text-zinc-900 underline decoration-lime-400 decoration-2 underline-offset-4 hover:decoration-lime-500"
        >
          Start again
        </Link>
      </p>
    </AuthCard>
  );
}

"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, AuthState } from "@/app/actions/auth";
import { GoogleAuthControls } from "./GoogleAuthControls";
import { AuthField } from "./AuthField";
import { AuthCard } from "./AuthCard";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { ProcessingScreen } from "@/components/ui/ProcessingScreen";

const initialState: AuthState = {};

export function LoginForm({
  googleError,
  initialEmail,
}: {
  googleError?: string;
  initialEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <AuthCard
      labelledBy="login-title"
      title="Welcome back"
      description="Log in to manage your stores and keep your business moving."
    >
        {isPending && (
          <ProcessingScreen
            variant="overlay"
            title="Signing you in"
            description="We’re securely connecting you to your Plato workspace."
          />
        )}
        {googleError === "account_exists" && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            An account already uses this email. Log in to continue.
          </p>
        )}
        <div>
          <GoogleAuthControls intent="login" error={googleError} />

          <form action={formAction} className="space-y-5" aria-busy={isPending}>
            {state?.error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {state.error}
              </p>
            )}

            <AuthField
              id="email"
              name="email"
              label="Email address"
              type="email"
              required
              defaultValue={initialEmail}
              autoComplete="email"
              placeholder="you@example.com"
            />

            <AuthField
              id="password"
              name="password"
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
            />

            <AuthSubmitButton pending={isPending} pendingLabel="Signing you in…">
              Log in
            </AuthSubmitButton>
          </form>
        </div>

        <p className="border-t border-zinc-200 pt-5 text-center text-sm text-zinc-500">
          New to Plato?{" "}
          <Link href="/signup" className="font-semibold text-zinc-900 underline decoration-lime-400 decoration-2 underline-offset-4 hover:decoration-lime-500">
            Create an account
          </Link>
        </p>
    </AuthCard>
  );
}

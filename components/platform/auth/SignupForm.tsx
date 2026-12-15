"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction, AuthState } from "@/app/actions/auth";
import { GoogleAuthControls } from "./GoogleAuthControls";
import { AuthField } from "./AuthField";
import { AuthCard } from "./AuthCard";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { ProcessingScreen } from "@/components/ui/ProcessingScreen";

const initialState: AuthState = {};

export function SignupForm({
  googleError,
  googleRegistration,
}: {
  googleError?: string;
  googleRegistration?: { name: string; email: string };
}) {
  const [state, formAction, isPending] = useActionState(signupAction, initialState);

  return (
    <AuthCard
      labelledBy="signup-title"
      title={googleRegistration ? "Finish setting up your account" : "Create your account"}
      description={
        googleRegistration
          ? "Your Google account is verified. Add your name and confirm the email below to get started."
          : "Set up your Plato workspace and bring your store online."
      }
      step={googleRegistration ? "Profile · 1 of 1" : undefined}
    >
        {isPending && (
          <ProcessingScreen
            variant="overlay"
            title={googleRegistration ? "Creating your account" : "Sending your code"}
            description={
              googleRegistration
                ? "We’re securely setting up your Plato workspace."
                : "We’re emailing you a 6-digit code to verify your address."
            }
          />
        )}
        <div>
          {!googleRegistration && (
            <GoogleAuthControls intent="signup" error={googleError} />
          )}

          <form action={formAction} className="space-y-5" aria-busy={isPending}>
            {state?.error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {state.error}
              </p>
            )}

            <AuthField
              id="name"
              name="name"
              label="Name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              defaultValue={googleRegistration?.name}
              autoComplete="name"
              placeholder="Your name"
            />

            {googleRegistration ? (
              <AuthField
                id="google-email"
                name="email"
                label="Email address"
                type="email"
                value={googleRegistration.email}
                readOnly
                verified
                autoComplete="email"
                aria-readonly="true"
              />
            ) : (
              <AuthField
                id="email"
                name="email"
                label="Email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            )}

            {!googleRegistration && (
              <AuthField
                id="password"
                name="password"
                label="Password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
            )}

            <AuthSubmitButton
              pending={isPending}
              pendingLabel={googleRegistration ? "Creating your account…" : "Sending your code…"}
            >
              {googleRegistration ? "Create my account" : "Create account"}
            </AuthSubmitButton>
            {!googleRegistration && (
              <p className="-mt-2 text-center text-xs text-zinc-400">
                We&apos;ll email you a 6-digit code to verify your address.
              </p>
            )}
          </form>
        </div>

        {!googleRegistration && (
          <p className="border-t border-zinc-200 pt-5 text-center text-sm text-zinc-500">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-zinc-900 underline decoration-lime-400 decoration-2 underline-offset-4 hover:decoration-lime-500">
              Log in
            </Link>
          </p>
        )}
    </AuthCard>
  );
}

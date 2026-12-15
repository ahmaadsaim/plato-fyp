const messages: Record<string, string> = {
  google_not_configured: "Google sign-in is not configured yet. Please use email or try again later.",
  google_oauth_failed: "Google sign-in could not be completed. Please try again.",
  google_database_failed: "Google sign-in could not save your account. Check the database connection and run the database migration.",
  google_session_failed: "Google verified your account, but we could not create your app session. Check PostgreSQL and run npm run db:migrate.",
  google_cancelled: "Google sign-in was cancelled.",
  google_account_not_found: "No Plato account was found. Continue to sign up to create one.",
  google_registration_expired: "Your Google signup link expired. Continue with Google to start again.",
  verification_expired: "Your email verification expired. Sign up again, or log in, to get a new code.",
  google_email_in_use: "This Google account is already connected to a different Plato account. Sign in with that account or contact support.",
};

export function GoogleAuthControls({
  intent,
  error,
}: {
  intent: "login" | "signup";
  error?: string;
}) {
  return (
    <>
      {error && messages[error] && (
        <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
          {messages[error]}
        </p>
      )}

      <a
        href={`/api/auth/google?intent=${intent}`}
        className="group flex w-full items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3.5 text-sm font-semibold text-zinc-900 shadow-[0_1px_2px_rgba(24,24,27,0.06)] transition-all duration-150 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_8px_20px_-6px_rgba(24,24,27,0.18)] active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-400/30"
      >
        <svg aria-hidden="true" className="h-5 w-5 transition-transform group-hover:scale-105" viewBox="0 0 48 48">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.38 37.99 46.98 31.95 46.98 24.55Z" />
          <path fill="#FBBC05" d="M10.53 28.59A14.42 14.42 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.55 2.56 10.78l7.97-6.19Z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
        </svg>
        Continue with Google
      </a>
      <p className="my-5 flex items-center gap-3 text-xs text-zinc-400 before:h-px before:flex-1 before:bg-zinc-200 after:h-px after:flex-1 after:bg-zinc-200">
        or continue with email
      </p>
    </>
  );
}
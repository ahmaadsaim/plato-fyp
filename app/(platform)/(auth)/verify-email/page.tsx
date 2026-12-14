import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/platform/auth/VerifyEmailForm";
import { getSessionUser } from "@/lib/auth";
import { getPendingVerification } from "@/lib/auth/email-verification";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; from?: string }>;
}) {
  if (await getSessionUser()) redirect("/dashboard");
  const pending = await getPendingVerification();
  if (!pending) redirect("/signup?error=verification_expired");

  const { notice, from } = await searchParams;
  return (
    <VerifyEmailForm
      email={pending.email}
      from={from === "login" ? "login" : undefined}
      notice={notice}
      initialResendIn={pending.resendInSeconds}
      initialNeedsNewCode={pending.expired || pending.attemptsLeft === 0}
    />
  );
}

"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { ProcessingScreen } from "@/components/ui/ProcessingScreen";
import { TextureButton } from "@/components/ui/texture-button";
import { ForkSpoonLoader } from "@/components/platform/ForkSpoonLoader";

/** "text" is a plain unstyled button; the rest are textured buttons. */
type SignOutSize = "text" | "sm" | "default" | "lg" | "icon" | "icon-sm";

function SignOutButton({
  children,
  className,
  size,
}: {
  children: ReactNode;
  className: string;
  size: SignOutSize;
}) {
  const { pending } = useFormStatus();
  const compact = size === "icon" || size === "icon-sm";

  if (size === "text") {
    return (
      <button type="submit" data-texture-disabled disabled={pending} aria-busy={pending} className={className}>
        {pending ? (
          <>
            <ForkSpoonLoader size={16} label="" color="currentColor" accentColor="#84cc16" />
            <span>Signing out…</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }

  return (
    <TextureButton
      variant="destructive"
      size={size}
      type="submit"
      disabled={pending}
      aria-busy={pending}
      title={pending ? "Signing out" : undefined}
      aria-label={compact ? (pending ? "Signing out" : "Sign out") : undefined}
      className={className}
    >
      {pending ? (
        <span className="inline-flex items-center justify-center gap-2">
          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
          {!compact && <span>Signing out…</span>}
        </span>
      ) : (
        children
      )}
    </TextureButton>
  );
}

function SignOutProcessing() {
  const { pending } = useFormStatus();
  if (!pending) return null;

  return (
    <ProcessingScreen
      variant="overlay"
      title="Signing out"
      description="Your session is ending."
    />
  );
}

export function SignOutForm({
  children,
  className,
  size = "default",
}: {
  children: ReactNode;
  className: string;
  size?: SignOutSize;
}) {
  return (
    <form action={logoutAction}>
      <SignOutButton className={className} size={size}>{children}</SignOutButton>
      <SignOutProcessing />
    </form>
  );
}

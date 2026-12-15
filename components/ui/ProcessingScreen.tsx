"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ForkSpoonLoader } from "@/components/platform/ForkSpoonLoader";

type ProcessingScreenProps = {
  title: string;
  description: string;
  variant?: "page" | "overlay";
};

export function ProcessingScreen({
  title,
  description,
  variant = "page",
}: ProcessingScreenProps) {
  const portalContainer = useSyncExternalStore(
    () => () => {},
    () => document.body,
    () => null,
  );

  const overlay = variant === "overlay";

  const content = (
    <div className="flex w-48 flex-col items-center gap-3 text-center">
      <ForkSpoonLoader
        size={56}
        label=""
        color={overlay ? "#ffffff" : "#18181b"}
        accentColor={overlay ? "#a3e635" : "#84cc16"}
      />
      <p className={`text-sm font-semibold ${overlay ? "text-white" : "text-zinc-800"}`}>{title}</p>
      <span className="sr-only">{description}</span>
    </div>
  );

  if (overlay) {
    const node = (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        aria-label={title}
        className="fixed inset-0 z-[30] flex items-center justify-center bg-zinc-950/60 px-5 py-8 backdrop-blur-md"
      >
        {content}
      </div>
    );

    return portalContainer ? createPortal(node, portalContainer) : null;
  }

  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={title}
      className="flex min-h-screen items-center justify-center bg-zinc-100 px-5 py-8"
    >
      {content}
    </main>
  );
}

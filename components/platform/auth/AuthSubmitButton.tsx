import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { ForkSpoonLoader } from "@/components/platform/ForkSpoonLoader";

/** The lime submit button of the login and signup forms; shows the fork-and-spoon loader while pending. */
export function AuthSubmitButton({
  pending,
  pendingLabel,
  children,
}: {
  pending: boolean;
  pendingLabel: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      data-texture-disabled
      disabled={pending}
      aria-busy={pending}
      className="btn-animate-lime inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 text-[15px] font-bold text-zinc-900 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-400/40 disabled:cursor-wait disabled:bg-lime-300"
    >
      {pending ? (
        <>
          <ForkSpoonLoader size={22} label="" color="#18181b" accentColor="#ffffff" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        <>
          <span>{children}</span>
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </>
      )}
    </button>
  );
}

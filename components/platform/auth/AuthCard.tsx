import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";

const PERKS = ["Free to start", "No card needed", "0% commission"];

/**
 * Login and signup shell, in the dashboard header's colours: a near-black, lime-tinted page with a faint
 * grid, the Plato wordmark on top, and the form in a white card.
 */
export function AuthCard({
  title,
  description,
  step,
  children,
  labelledBy,
}: {
  title: string;
  description: string;
  step?: string;
  children: ReactNode;
  labelledBy: string;
}) {
  return (
    <main className={`relative isolate flex min-h-screen flex-col overflow-hidden text-zinc-900 ${DARK_SURFACE}`}>
      {/* The navbar's lime-tinted surface, a soft glow behind the card and a faint grid fading out at the edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_45%,#000_20%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-400/10 blur-3xl"
      />

      <header className="flex h-16 shrink-0 items-center px-5 sm:px-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-2">
        <Link href="/" aria-label="Plato home" className="mb-7 block rounded-lg">
          <PlatoWordmark className="h-12 w-auto text-lime-400 sm:h-14" />
        </Link>

        <section
          aria-labelledby={labelledBy}
          className="w-full max-w-md rounded-[1.75rem] bg-white p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:p-8"
        >
          <header className="mb-7 space-y-2.5 text-center">
            {step && (
              <span className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-lime-400">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
                {step}
              </span>
            )}
            <h1 id={labelledBy} className="text-[1.75rem] font-semibold tracking-[-0.03em] text-zinc-900">
              {title}
            </h1>
            <p className="mx-auto max-w-xs text-sm leading-6 text-zinc-500">{description}</p>
          </header>
          <div className="space-y-5">{children}</div>
        </section>

        <ul className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-semibold text-zinc-400">
          {PERKS.map((perk) => (
            <li key={perk} className="flex items-center gap-1.5">
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-lime-400" strokeWidth={2.5} />
              {perk}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

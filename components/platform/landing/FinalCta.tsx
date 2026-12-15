import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";

export function FinalCta() {
  return (
    <section className="px-3 sm:px-6 py-6 bg-white">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-lime-400 px-6 sm:px-12 py-16 md:py-24 text-center">
        {/* A faint grid over the lime */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-40 bg-[linear-gradient(to_right,rgba(24,24,27,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(24,24,27,0.08)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_30%,transparent_100%)]"
        />

        {/* Dishes resting in the corners */}
        <Pic size={224} aria-hidden="true" src={FOOD.doubleSmash} alt="" className="hidden md:block absolute -left-10 -bottom-10 h-56 w-56 rotate-[-12deg] rounded-full object-cover ring-8 ring-lime-300" />
        <Pic size={224} aria-hidden="true" src={FOOD.pepperoniPizza} alt="" className="hidden md:block absolute -right-8 -top-10 h-48 w-48 rotate-[10deg] rounded-full object-cover ring-8 ring-lime-300" />

        <div className="relative max-w-3xl mx-auto">
          <p className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-lime-400">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
            Your first order could be minutes away
          </p>
          <h2 className="mt-6 text-4xl sm:text-6xl font-semibold tracking-[-0.04em] text-zinc-900 leading-[1.02]">
            Open your restaurant online today.
          </h2>
          <p className="mt-5 text-base sm:text-lg text-zinc-800/80 leading-relaxed">Name your store, snap your menu, share your link.</p>
          <div className="mt-9 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              href="/signup"
              className="btn-animate-dark inline-flex items-center justify-center gap-2 rounded-full bg-zinc-900 px-7 py-3.5 text-[15px] font-semibold text-white"
            >
              Start for free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center justify-center rounded-full bg-white/60 px-7 py-3.5 text-[15px] font-semibold text-zinc-900 ring-1 ring-zinc-900/10 hover:bg-white transition-colors"
            >
              Browse store designs
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-zinc-800">
            {["Free to start", "No card needed", "0% commission"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="h-4 w-4" strokeWidth={2.5} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import type { ThemeSummary } from "@/lib/theme/types";
import { themePalette } from "@/lib/theme/palette";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";

interface StorePreviewProps {
  theme?: ThemeSummary;
  name: string;
  logo: string;
  live?: boolean;
}

type Palette = ReturnType<typeof themePalette> & { surface: string };

const FALLBACK: Palette = {
  primary: "#84cc16",
  secondary: "#18181b",
  button: "#18181b",
  buttonText: "#ffffff",
  card: "#ffffff",
  background: "#fafafa",
  text: "#18181b",
  fontStyle: "sans",
  surface: "#f4f4f5",
};

const FADE: React.CSSProperties = { transition: "background-color 400ms, border-color 400ms, color 400ms" };

/** A plain bar standing in for a line of text, an image or a button. */
function Bar({ color, className = "", style }: { color: string; className?: string; style?: React.CSSProperties }) {
  return <span className={`block ${className}`} style={{ backgroundColor: color, ...FADE, ...style }} />;
}

/** The owner's logo, or Plato's in black until they upload one. */
function Logo({ logo, className = "h-7" }: { logo: string; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-1.5 shadow-sm ring-1 ring-black/5 ${className}`}>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-full max-w-[3.5rem] object-contain py-0.5" />
      ) : (
        <PlatoWordmark className="h-[60%] w-auto text-black" />
      )}
    </span>
  );
}

/** The store name as typed, kept short; the rest of the page is drawn as lines. */
function Name({ name, color, className = "" }: { name: string; color: string; className?: string }) {
  return (
    <span className={`block truncate text-[11px] font-bold leading-tight ${className}`} style={{ color, ...FADE }}>
      {name.trim() || "Your restaurant"}
    </span>
  );
}

/**
 * A phone with a simple drawing of the chosen design: its colours and the way its page is laid out,
 * with lines in place of text and pictures. Light to draw, and it changes as soon as a design is picked.
 */
export function StorePreview({ theme, name, logo, live }: StorePreviewProps) {
  const p: Palette = theme ? { ...themePalette(theme.tokens), surface: theme.tokens.colors.surface ?? themePalette(theme.tokens).card } : FALLBACK;
  const design = theme?.design ?? "default";

  return (
    <div className="relative mx-auto w-[286px] select-none" aria-hidden="true">
      {/* Side buttons */}
      <span className="absolute -left-[3px] top-28 h-7 w-[4px] rounded-l-sm bg-zinc-700" />
      <span className="absolute -left-[3px] top-40 h-12 w-[4px] rounded-l-sm bg-zinc-700" />
      <span className="absolute -left-[3px] top-[13.5rem] h-12 w-[4px] rounded-l-sm bg-zinc-700" />
      <span className="absolute -right-[3px] top-44 h-20 w-[4px] rounded-r-sm bg-zinc-700" />

      <div className="rounded-[3.1rem] bg-gradient-to-br from-zinc-500 via-zinc-800 to-zinc-600 p-[2.5px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
        <div className="rounded-[2.95rem] bg-black p-[8px]">
          <div className="relative h-[566px] w-[265px] overflow-hidden rounded-[2.45rem]" style={{ backgroundColor: p.background, ...FADE }}>
            <AnimatePresence initial={false}>
              <motion.div
                key={design}
                className="absolute inset-0 flex flex-col"
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{ backgroundColor: p.background, ...FADE }}
              >
                <StatusBar color={p.text} />
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <Page design={design} p={p} name={name} logo={logo} />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Island, home bar and glass */}
            <span className="absolute left-1/2 top-2.5 z-10 h-[24px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
            <span className="absolute bottom-2 left-1/2 z-10 h-1 w-24 -translate-x-1/2 rounded-full" style={{ backgroundColor: p.text, opacity: 0.7, ...FADE }} />
            <div className="pointer-events-none absolute inset-0 z-10 rounded-[2.45rem] bg-[linear-gradient(115deg,rgba(255,255,255,0.12)_0%,transparent_35%)]" />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {live && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.3 }}
            className="absolute -right-6 top-20 z-20 flex items-center gap-1.5 rounded-full bg-lime-400 px-3 py-1.5 text-xs font-bold text-zinc-900 shadow-[0_10px_30px_-6px_rgba(163,230,53,0.8)]"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-zinc-900 opacity-50" />
              <span className="relative h-2 w-2 rounded-full bg-zinc-900" />
            </span>
            Live
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatusBar({ color }: { color: string }) {
  return (
    <div className="flex h-10 shrink-0 items-center justify-between px-7 pt-1 text-[11px] font-semibold" style={{ color, ...FADE }}>
      <span>9:41</span>
      <span className="flex items-center gap-1">
        <Signal className="h-3 w-3" strokeWidth={2.5} />
        <Wifi className="h-3 w-3" strokeWidth={2.5} />
        <BatteryFull className="h-3.5 w-3.5" strokeWidth={2} />
      </span>
    </div>
  );
}

function Page({ design, p, name, logo }: { design: string; p: Palette; name: string; logo: string }) {
  const soft = `color-mix(in srgb, ${p.text} 18%, transparent)`;
  const tint = `color-mix(in srgb, ${p.primary} 22%, ${p.card})`;

  /* Bold and loud: a red-hot banner, round category badges, a zigzag edge. */
  if (design === "crunch") {
    return (
      <>
        <div className="flex h-6 items-center justify-center" style={{ backgroundColor: p.card, ...FADE }}>
          <Bar color={soft} className="h-1.5 w-28 rounded-full" />
        </div>
        <div className="flex items-center gap-2 px-3 py-2.5">
          <Logo logo={logo} />
          <Name name={name} color={p.text} className="flex-1 uppercase" />
          <span className="h-7 w-7 rounded-full border-2" style={{ borderColor: p.text, ...FADE }} />
        </div>
        <div className="relative h-[210px] overflow-hidden px-4 pt-5" style={{ backgroundColor: p.primary, ...FADE }}>
          <Bar color="rgba(255,255,255,0.85)" className="h-3 w-20 rounded-sm" />
          <div className="mt-3 space-y-2">
            <Bar color="#fff" className="h-5 w-44 rounded-sm" />
            <Bar color="#fff" className="h-5 w-36 rounded-sm" />
            <Bar color="#fff" className="h-5 w-40 rounded-sm" />
          </div>
          <Bar color="rgba(255,255,255,0.6)" className="mt-3 h-2 w-40 rounded-full" />
          <div className="mt-4 flex gap-2">
            <span className="h-8 w-20 rounded-full bg-white" />
            <span className="h-8 w-20 rounded-full border-2 border-white" />
          </div>
          <span className="absolute -bottom-12 -right-8 h-32 w-32 rounded-full border-[6px] border-white" style={{ backgroundColor: p.secondary, ...FADE }} />
        </div>
        <div className="h-2" style={{ background: `repeating-linear-gradient(90deg, ${p.primary} 0 10px, transparent 10px 20px)` }} />
        <div className="px-4 pt-4" style={{ backgroundColor: p.surface, ...FADE }}>
          <Bar color={p.text} className="mx-auto h-3 w-32 rounded-sm" />
          <div className="mt-3 flex justify-between pb-4">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex flex-col items-center gap-1.5">
                <span className="h-12 w-12 rounded-full border-[3px]" style={{ borderColor: p.primary, backgroundColor: p.card, ...FADE }} />
                <Bar color={soft} className="h-1.5 w-9 rounded-full" />
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-2 px-3 pt-3">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-xl p-2" style={{ backgroundColor: p.card, ...FADE }}>
              <span className="h-12 w-12 rounded-lg" style={{ backgroundColor: tint, ...FADE }} />
              <span className="flex-1 space-y-1.5">
                <Bar color={p.text} className="h-2 w-24 rounded-sm" />
                <Bar color={soft} className="h-1.5 w-32 rounded-full" />
                <Bar color={p.primary} className="h-2 w-10 rounded-sm" />
              </span>
            </div>
          ))}
        </div>
      </>
    );
  }

  /* Quiet and classic: centred heading, a dark band, a printed menu with dotted leaders. */
  if (design === "maison") {
    return (
      <div className="flex flex-col items-center">
        <div className="flex w-full items-center justify-between px-4 py-2">
          <span className="space-y-1">
            <Bar color={p.text} className="h-0.5 w-4" />
            <Bar color={p.text} className="h-0.5 w-4" />
          </span>
          <Logo logo={logo} />
          <Bar color={soft} className="h-0.5 w-4" />
        </div>
        <Name name={name} color={p.text} className="mt-1 max-w-[80%] text-center font-serif text-[13px] font-semibold" />
        <Bar color={p.primary} className="mt-2 h-px w-10" />
        <div className="mt-4 flex h-[170px] w-full flex-col items-center justify-center gap-2.5" style={{ backgroundColor: p.secondary, ...FADE }}>
          <Bar color={p.background} className="h-1.5 w-16 opacity-60" />
          <Bar color={p.background} className="h-4 w-44" />
          <Bar color={p.background} className="h-4 w-32" />
          <span className="mt-2 h-7 w-24 border" style={{ borderColor: p.background, ...FADE }} />
        </div>
        {[0, 1].map((section) => (
          <div key={section} className="mt-5 w-full px-6">
            <div className="flex items-center gap-2">
              <span className="h-px flex-1" style={{ backgroundColor: soft }} />
              <Bar color={p.text} className="h-2 w-16" />
              <span className="h-px flex-1" style={{ backgroundColor: soft }} />
            </div>
            <div className="mt-3 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <span className="flex items-end gap-1.5">
                    <Bar color={p.text} className={`h-1.5 ${i === 1 ? "w-24" : "w-20"}`} />
                    <span className="mb-px flex-1 border-b-2 border-dotted" style={{ borderColor: p.primary, ...FADE }} />
                    <Bar color={p.text} className="h-1.5 w-6" />
                  </span>
                  <Bar color={soft} className="mt-1.5 h-1 w-32" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  /* Playful and loud: thick outlines, hard shadows, tilted stickers. */
  if (design === "street") {
    const box: React.CSSProperties = { border: `2px solid ${p.text}`, boxShadow: `3px 3px 0 ${p.text}`, ...FADE };
    return (
      <>
        <Bar color={p.text} className="h-5" />
        <div className="mx-3 mt-2.5 flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ ...box, backgroundColor: p.card }}>
          <Logo logo={logo} className="h-6" />
          <Name name={name} color={p.text} className="flex-1" />
          <span className="h-5 w-8 rounded" style={{ ...box, boxShadow: "none", backgroundColor: p.button }} />
        </div>
        <div className="relative mt-3 px-4 py-5" style={{ backgroundColor: p.surface, ...FADE }}>
          <div className="space-y-2">
            <Bar color={p.text} className="h-5 w-36 rounded-sm" />
            <Bar color={p.text} className="h-5 w-28 rounded-sm" />
            <Bar color={soft} className="h-2 w-32 rounded-full" />
          </div>
          <span className="mt-4 block h-8 w-24 rounded-md" style={{ ...box, backgroundColor: p.button }} />
          <span className="absolute right-4 top-6 h-24 w-20 rotate-6 rounded-lg" style={{ ...box, backgroundColor: p.primary }} />
          <span className="absolute right-14 top-24 h-10 w-10 -rotate-12 rounded-full" style={{ ...box, backgroundColor: p.card }} />
        </div>
        <div className="mt-4 flex gap-2 px-3">
          {[p.primary, p.card, p.button].map((color, i) => (
            <span key={i} className="h-7 flex-1 rounded-full" style={{ ...box, boxShadow: "none", backgroundColor: color }} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 px-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-lg p-1.5" style={{ ...box, backgroundColor: p.card }}>
              <span className="block h-14 rounded" style={{ backgroundColor: i % 2 ? p.primary : tint, ...FADE }} />
              <Bar color={p.text} className="mt-1.5 h-1.5 w-16 rounded-sm" />
              <Bar color={p.text} className="mt-1 h-1.5 w-8 rounded-sm opacity-60" />
            </div>
          ))}
        </div>
      </>
    );
  }

  /* Soft and airy: a floating pill bar, rounded everything, an arched picture. */
  if (design === "bloom") {
    return (
      <div className="px-3">
        <div className="flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 shadow-sm" style={{ backgroundColor: p.card, ...FADE }}>
          <Logo logo={logo} className="h-6 rounded-full" />
          <Name name={name} color={p.text} className="flex-1" />
          <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.surface, ...FADE }} />
        </div>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Bar color={p.primary} className="h-1.5 w-16 rounded-full opacity-70" />
            <Bar color={p.text} className="h-4 w-full rounded-full" />
            <Bar color={p.text} className="h-4 w-3/4 rounded-full" />
            <Bar color={soft} className="h-2 w-full rounded-full" />
            <Bar color={soft} className="h-2 w-2/3 rounded-full" />
            <div className="flex gap-1.5 pt-2">
              <Bar color={p.button} className="h-7 w-20 rounded-full" />
              <span className="h-7 w-14 rounded-full border" style={{ borderColor: soft }} />
            </div>
          </div>
          <span className="h-36 w-24 shrink-0 rounded-b-2xl rounded-t-full" style={{ backgroundColor: p.primary, ...FADE }} />
        </div>
        <div className="mt-5 flex gap-4 px-1">
          {[0, 1].map((i) => (
            <span key={i} className="space-y-1">
              <Bar color={p.text} className="h-3 w-10 rounded-full" />
              <Bar color={soft} className="h-1.5 w-12 rounded-full" />
            </span>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <span className="col-span-2 h-28 rounded-2xl" style={{ backgroundColor: p.surface, ...FADE }} />
          <span className="h-28 rounded-2xl" style={{ backgroundColor: p.card, ...FADE }} />
          <span className="h-24 rounded-2xl" style={{ backgroundColor: p.card, ...FADE }} />
          <span className="col-span-2 h-24 rounded-2xl" style={{ backgroundColor: tint, ...FADE }} />
        </div>
      </div>
    );
  }

  /* Clean and modern: heading and button, category chips, a two-column menu. */
  return (
    <div className="px-3">
      <div className="flex items-center gap-2 py-1">
        <Logo logo={logo} />
        <Name name={name} color={p.text} className="flex-1" />
        <span className="h-7 w-7 rounded-full" style={{ backgroundColor: p.primary, ...FADE }} />
      </div>
      <div className="mt-3 h-[150px] rounded-2xl p-4" style={{ backgroundColor: tint, ...FADE }}>
        <Bar color={p.text} className="h-4 w-40 rounded-md" />
        <Bar color={p.text} className="mt-2 h-4 w-28 rounded-md" />
        <Bar color={soft} className="mt-3 h-2 w-36 rounded-full" />
        <Bar color={p.button} className="mt-5 h-8 w-24 rounded-lg" />
      </div>
      <div className="mt-4 flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <Bar key={i} color={i === 0 ? p.primary : p.card} className="h-7 flex-1 rounded-full shadow-sm" />
        ))}
      </div>
      <Bar color={p.text} className="mt-5 h-3 w-20 rounded-md" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl p-1.5 shadow-sm ring-1 ring-black/5" style={{ backgroundColor: p.card, ...FADE }}>
            <span className="block h-16 rounded-lg" style={{ backgroundColor: tint, ...FADE }} />
            <Bar color={p.text} className="mt-2 h-2 w-16 rounded-full" />
            <span className="mt-1.5 flex items-center justify-between">
              <Bar color={p.primary} className="h-2 w-8 rounded-full" />
              <Bar color={p.button} className="h-5 w-5 rounded-full" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import type { ThemeSummary } from "@/lib/theme/types";
import { themePalette } from "@/lib/theme/palette";

const bar = (color: string, className: string) => <span className={`block ${className}`} style={{ backgroundColor: color }} />;

/** A tiny drawing of the theme's page, in its own colours and its own arrangement. */
export function ThemeThumbnail({ theme }: { theme: ThemeSummary }) {
  const p = themePalette(theme.tokens);
  const surface = theme.tokens.colors.surface ?? p.card;
  const frame = "flex h-24 w-full flex-col overflow-hidden";
  const page = { backgroundColor: p.background };

  if (theme.design === "crunch") {
    return (
      <span aria-hidden="true" className={frame} style={page}>
        {bar(p.card, "h-3 shrink-0")}
        <span className="flex h-11 shrink-0 items-center justify-between px-2" style={{ backgroundColor: p.primary }}>
          <span className="space-y-1">{bar("#fff", "h-2 w-14")}{bar("#fff", "h-2 w-10")}{bar("#fff", "mt-1 h-2 w-6 rounded-full")}</span>
          <span className="h-8 w-8 rounded-full border-2 border-white bg-white/30" />
        </span>
        <span className="flex flex-1 items-center justify-center gap-2" style={{ backgroundColor: surface }}>
          {[0, 1, 2, 3].map((i) => <span key={i} className="h-4 w-4 rounded-full border-2" style={{ borderColor: p.primary }} />)}
        </span>
        <span className="h-1.5 shrink-0" style={{ background: `repeating-linear-gradient(90deg, ${p.primary} 0 6px, transparent 6px 12px)` }} />
      </span>
    );
  }

  if (theme.design === "maison") {
    return (
      <span aria-hidden="true" className={`${frame} items-center`} style={page}>
        <span className="my-1.5">{bar(p.text, "h-1 w-10")}</span>
        <span className="flex h-9 w-full shrink-0 flex-col items-center justify-center gap-1" style={{ backgroundColor: p.secondary }}>
          {bar(p.background, "h-1.5 w-16")}{bar(p.background, "h-1 w-8 opacity-60")}
        </span>
        <span className="mt-2 w-full space-y-1.5 px-4">
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex items-end gap-1">
              {bar(p.text, "h-1 w-8")}
              <span className="flex-1 border-b border-dotted" style={{ borderColor: p.primary }} />
              {bar(p.text, "h-1 w-3")}
            </span>
          ))}
        </span>
      </span>
    );
  }

  if (theme.design === "street") {
    const box: React.CSSProperties = { border: `1.5px solid ${p.text}`, boxShadow: `2px 2px 0 ${p.text}` };
    return (
      <span aria-hidden="true" className={frame} style={page}>
        {bar(p.text, "h-2 shrink-0")}
        <span className="mx-1.5 mt-1 block h-3 shrink-0 rounded" style={{ ...box, backgroundColor: p.card }} />
        <span className="mt-1.5 flex shrink-0 items-center justify-between px-2 py-1.5" style={{ backgroundColor: surface }}>
          <span className="space-y-1">{bar(p.text, "h-2 w-14")}{bar(p.text, "h-2 w-9")}<span className="block h-2.5 w-8 rounded-sm" style={{ ...box, backgroundColor: p.button }} /></span>
          <span className="h-8 w-7 rotate-6 rounded" style={{ ...box, backgroundColor: p.primary }} />
        </span>
        <span className="mt-1.5 flex gap-2 px-2">
          {[p.primary, p.card].map((color, i) => <span key={i} className="h-4 flex-1 rounded" style={{ ...box, backgroundColor: color }} />)}
        </span>
      </span>
    );
  }

  if (theme.design === "bloom") {
    return (
      <span aria-hidden="true" className={`${frame} gap-1.5 p-1.5`} style={page}>
        <span className="block h-3 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: p.card }} />
        <span className="flex shrink-0 items-center justify-between px-1">
          <span className="space-y-1">{bar(p.text, "h-1.5 w-12 rounded-full")}{bar(p.text, "h-1.5 w-8 rounded-full")}{bar(p.button, "h-2.5 w-8 rounded-full")}</span>
          <span className="h-10 w-8 rounded-t-full rounded-b-md" style={{ backgroundColor: p.primary }} />
        </span>
        <span className="grid flex-1 grid-cols-3 gap-1">
          <span className="col-span-2 rounded-lg" style={{ backgroundColor: surface }} />
          <span className="rounded-lg" style={{ backgroundColor: p.card }} />
        </span>
      </span>
    );
  }

  return (
    <span aria-hidden="true" className={`${frame} justify-center gap-1.5 p-2`} style={page}>
      <span className="flex items-center justify-between">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.primary }} />
        <span className="h-1 w-8 rounded-full opacity-30" style={{ backgroundColor: p.text }} />
      </span>
      {bar(p.text, "h-1.5 w-3/4 rounded-full")}
      {bar(p.button, "h-2.5 w-9 rounded")}
      <span className="grid grid-cols-3 gap-1">
        {[0, 1, 2].map((i) => <span key={i} className="h-6 rounded border border-black/5" style={{ backgroundColor: p.card }} />)}
      </span>
    </span>
  );
}

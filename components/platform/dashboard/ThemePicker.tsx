"use client";

import React from "react";
import { Check } from "lucide-react";
import type { ThemeSummary } from "@/lib/theme/types";
import { ThemeThumbnail } from "./ThemeThumbnail";

interface ThemePickerProps {
  themes: ThemeSummary[];
  value: string;
  onChange: (themeId: string) => void;
}

/**
 * The themes an owner is offered: the ones with their own layout. The older colour styles still
 * load for stores that use them. A database without any layout themes offers what it has.
 */
export function pickableThemes(themes: ThemeSummary[]) {
  const designs = themes.filter((theme) => theme.design);
  return designs.length ? designs : themes;
}

/** A card for each theme on offer. */
export function ThemePicker({ themes, value, onChange }: ThemePickerProps) {
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto p-0.5">
      {pickableThemes(themes).map((theme) => {
        const selected = theme.id === value;
        return (
          <button
            key={theme.id}
            type="button"
            data-texture-disabled
            role="radio"
            aria-checked={selected}
            title={theme.description}
            onClick={() => onChange(theme.id)}
            className={`p-1.5 rounded-xl border text-left bg-white transition-all cursor-pointer ${
              selected ? "border-lime-500 ring-2 ring-lime-500/20" : "border-zinc-200 hover:border-zinc-300"
            }`}
          >
            <span className="block overflow-hidden rounded-lg border border-black/10">
              <ThemeThumbnail theme={theme} />
            </span>
            <span className="flex items-center justify-between gap-1 mt-1.5 px-1">
              <span className="text-xs font-bold text-zinc-900 truncate">{theme.name}</span>
              {selected && <Check className="w-3.5 h-3.5 text-lime-600 shrink-0" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

"use client";

import React from "react";
import { Check } from "lucide-react";
import type { ThemeSummary } from "@/lib/theme/types";
import { themePalette } from "@/lib/theme/palette";

interface ThemePickerProps {
  themes: ThemeSummary[];
  value: string;
  onChange: (themeId: string) => void;
}

/** Cards for every theme in the database, each showing its own colours. */
export function ThemePicker({ themes, value, onChange }: ThemePickerProps) {
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto p-0.5">
      {themes.map((theme) => {
        const palette = themePalette(theme.tokens);
        const selected = theme.id === value;
        return (
          <button
            key={theme.id}
            type="button"
            role="radio"
            aria-checked={selected}
            title={theme.description}
            onClick={() => onChange(theme.id)}
            className={`p-2.5 rounded-xl border text-left bg-white transition-all cursor-pointer ${
              selected ? "border-lime-500 ring-2 ring-lime-500/20" : "border-zinc-200 hover:border-zinc-300"
            }`}
          >
            <span
              className="flex items-center gap-1.5 h-9 px-2 rounded-lg border border-black/10"
              style={{ backgroundColor: palette.background }}
            >
              {[palette.primary, palette.card, palette.text].map((color, index) => (
                <span
                  key={index}
                  className="w-4 h-4 rounded-full border border-black/10"
                  style={{ backgroundColor: color }}
                />
              ))}
            </span>
            <span className="flex items-center justify-between gap-1 mt-1.5">
              <span className="text-xs font-bold text-zinc-900 truncate">{theme.name}</span>
              {selected && <Check className="w-3.5 h-3.5 text-lime-600 shrink-0" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

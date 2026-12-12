"use client";

import React from "react";
import { ArrowLeft, Bold, CaseUpper, Italic } from "lucide-react";
import { EDITABLE_TEXT, type TextStyle } from "@/lib/theme/editable";

/** "hero.title" → its section and field, with names to show. */
export function describeText(key: string) {
  const [section, field] = key.split(".");
  const group = EDITABLE_TEXT[section as keyof typeof EDITABLE_TEXT];
  const label = (group?.fields as Record<string, string> | undefined)?.[field];
  return group && label ? { section, field, sectionLabel: group.label, label } : null;
}

const TOGGLES = [
  { key: "bold", label: "Bold", Icon: Bold },
  { key: "italic", label: "Italic", Icon: Italic },
  { key: "uppercase", label: "All capitals", Icon: CaseUpper },
] as const;

/** Wording and styling of the one piece of text clicked in the preview. */
export function TextEditorPanel({
  name,
  value,
  style,
  onText,
  onStyle,
  onReset,
  onClose,
}: {
  name: { sectionLabel: string; label: string };
  value: string;
  style: TextStyle;
  onText: (text: string) => void;
  onStyle: (patch: Partial<TextStyle>) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  return (
    <div className="space-y-6">
      <button
        type="button"
        data-texture-disabled
        onClick={onClose}
        className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All settings
      </button>

      <div>
        <p className="text-[11px] font-medium text-zinc-500">{name.sectionLabel}</p>
        <label htmlFor="edit-text" className="text-sm font-bold text-zinc-900">
          {name.label}
        </label>
        <textarea
          id="edit-text"
          rows={3}
          maxLength={400}
          value={value}
          onChange={(e) => onText(e.target.value.replace(/\n/g, " "))}
          placeholder="Empty uses the theme's text"
          className="mt-2 w-full resize-none rounded-xl border border-zinc-200 px-3 py-2 text-xs text-zinc-900 focus:border-lime-500 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="edit-size" className="flex justify-between text-xs font-bold text-zinc-900">
          Size
          <span className="font-medium text-zinc-500">{style.size ?? 100}%</span>
        </label>
        <input
          id="edit-size"
          type="range"
          min={70}
          max={160}
          step={5}
          value={style.size ?? 100}
          onChange={(e) => onStyle({ size: Number(e.target.value) })}
          className="mt-2 w-full accent-lime-500"
        />
      </div>

      <div className="flex gap-2">
        {TOGGLES.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            data-texture-disabled
            title={label}
            aria-label={label}
            aria-pressed={!!style[key]}
            onClick={() => onStyle({ [key]: !style[key] })}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer ${
              style[key] ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2">
        <label htmlFor="edit-color" className="text-xs text-zinc-700">
          Text colour
        </label>
        <span className="flex items-center gap-2">
          {style.color ? (
            <button
              type="button"
              data-texture-disabled
              onClick={() => onStyle({ color: undefined })}
              className="text-[11px] font-semibold text-zinc-500 hover:underline cursor-pointer"
            >
              Use theme colour
            </button>
          ) : (
            <span className="text-[11px] text-zinc-400">Theme colour</span>
          )}
          <input
            id="edit-color"
            type="color"
            value={style.color ?? "#888888"}
            onChange={(e) => onStyle({ color: e.target.value })}
            className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-black/10 [&::-webkit-color-swatch-wrapper]:p-0"
          />
        </span>
      </div>

      <button
        type="button"
        data-texture-disabled
        onClick={onReset}
        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
      >
        Reset this text
      </button>
    </div>
  );
}

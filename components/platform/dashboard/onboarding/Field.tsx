"use client";

import React, { type InputHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** The input look from the sign-in pages: soft grey, lime ring on focus. */
export const INPUT_CLASS =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-sm font-normal text-zinc-900 outline-none transition placeholder:text-zinc-400 hover:border-zinc-300 focus:border-lime-500 focus:bg-white focus:ring-4 focus:ring-lime-400/25 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-400/20";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon?: ReactNode;
  hint?: string;
  error?: string | null;
  trailing?: ReactNode;
};

export function Field({ id, label, icon, hint, error, trailing, className = "", ...inputProps }: FieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center justify-between gap-3 text-sm font-semibold text-zinc-800">
        <span className="flex items-center gap-2">
          {icon && <span className="text-lime-600">{icon}</span>}
          {label}
        </span>
        {hint && <span className="text-[11px] font-medium text-zinc-400">{hint}</span>}
      </label>
      <div className="relative">
        <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...inputProps} className={`${INPUT_CLASS} ${trailing ? "pr-24" : ""} ${className}`} />
        {trailing && <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div>}
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden text-xs font-medium text-red-600"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

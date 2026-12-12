import React from "react";

/** A small pill label that opens each section. */
export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${
        dark ? "bg-white/10 text-lime-300 ring-1 ring-white/10" : "bg-white text-zinc-600 ring-1 ring-zinc-200"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dark ? "bg-lime-400" : "bg-lime-500"}`} />
      {children}
    </span>
  );
}

/** Eyebrow, headline and intro, in the dashboard's type: semibold, tight, zinc. */
export function SectionHeading({
  eyebrow,
  title,
  text,
  align = "center",
  dark = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: React.ReactNode;
  align?: "center" | "left";
  dark?: boolean;
}) {
  return (
    <div className={align === "center" ? "max-w-2xl mx-auto text-center" : "max-w-xl"}>
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2
        className={`mt-5 text-3xl sm:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.08] ${dark ? "text-white" : "text-zinc-900"}`}
      >
        {title}
      </h2>
      {text && (
        <p className={`mt-4 text-base sm:text-lg leading-relaxed ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{text}</p>
      )}
    </div>
  );
}

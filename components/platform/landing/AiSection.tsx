import React from "react";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";
import { ArrowUp, Check, Sparkles } from "lucide-react";
import { SectionHeading } from "./shared";
import { ORDER_STATUS_STYLE } from "./DashboardMockups";

const PROMPTS = ["What sold best today?", "Which orders are waiting?", "Add the items on this menu", "Put 10% off fries tonight"];

export function AiSection() {
  return (
    <section id="ai" className="py-24 md:py-28 px-5 bg-white border-y border-zinc-200">
      <div className="max-w-6xl mx-auto">
        <SectionHeading
          eyebrow="Plato AI"
          title="An assistant that knows your restaurant"
          text="Built into the dashboard and connected to your own orders and menu. Ask it anything, or hand it the busywork."
        />

        {/* The ask bar, as it sits in the dashboard */}
        <div aria-hidden="true" className="mx-auto mt-10 max-w-2xl">
          <div className="flex items-center gap-3 rounded-full bg-[#F6F6F7] p-2 pl-5 ring-1 ring-zinc-200 shadow-[0_20px_40px_-25px_rgba(24,24,27,0.35)]">
            <Sparkles className="h-4 w-4 shrink-0 text-lime-600" />
            <span className="flex-1 truncate text-sm sm:text-[15px] text-zinc-400">Ask Plato anything about your restaurant…</span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime-400 text-zinc-900">
              <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
            </span>
          </div>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {PROMPTS.map((prompt) => (
              <li key={prompt} className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-500">
                {prompt}
              </li>
            ))}
          </ul>
        </div>

        {/* What comes back */}
        <div aria-hidden="true" className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Answer className="lg:col-span-7" question="How did we do this week?" tag="Sales">
            <p className="text-sm text-zinc-700 leading-relaxed">
              A strong week: <b className="font-semibold text-zinc-900">Rs 184,250</b>, up 18%. Saturday was your best day, and the Double Smash
              was the top seller again.
            </p>
            <div className="mt-4 grid grid-cols-[1fr_auto] items-end gap-5">
              <div className="flex h-24 items-end gap-1.5">
                {[40, 55, 48, 70, 62, 95, 74].map((h, i) => (
                  <span key={i} className="flex h-full flex-1 flex-col justify-end gap-1">
                    <span className={`w-full rounded-md ${i === 5 ? "bg-lime-500" : "bg-zinc-200"}`} style={{ height: `${h}%` }} />
                    <span className="text-center text-[9px] font-semibold text-zinc-400">{"MTWTFSS"[i]}</span>
                  </span>
                ))}
              </div>
              <div className="space-y-2">
                {[
                  ["Orders", "312"],
                  ["Avg. order", "Rs 590"],
                ].map(([label, value]) => (
                  <p key={label} className="rounded-xl bg-white px-3 py-2 ring-1 ring-zinc-200">
                    <span className="block text-[10px] font-semibold text-zinc-500">{label}</span>
                    <span className="block text-sm font-semibold">{value}</span>
                  </p>
                ))}
              </div>
            </div>
          </Answer>

          <Answer className="lg:col-span-5" question="Which orders are waiting?" tag="Orders">
            <p className="text-sm text-zinc-700">Three need you now. The oldest came in 6 minutes ago.</p>
            <div className="mt-3 space-y-1.5">
              {[
                ["#1049", "Ayesha M.", "Rs 1,840", "New"],
                ["#1048", "Hamza R.", "Rs 2,340", "New"],
                ["#1047", "Sara K.", "Rs 890", "Preparing"],
              ].map(([no, who, total, status]) => (
                <p key={no} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 ring-1 ring-zinc-200">
                  <span className="text-[11px] font-semibold">
                    {no} · {who} <span className="font-normal text-zinc-400">· {total}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${ORDER_STATUS_STYLE[status]}`}>{status}</span>
                </p>
              ))}
            </div>
            <span className="mt-3 inline-flex rounded-full bg-zinc-900 px-3 py-1.5 text-[11px] font-semibold text-white">Accept both new orders</span>
          </Answer>

          <Answer
            className="lg:col-span-5"
            question={
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-5 flex-col gap-0.5 rounded-sm bg-white p-0.5 ring-1 ring-zinc-300">
                  {[0, 1, 2, 3].map((n) => <span key={n} className="h-px bg-zinc-300" />)}
                </span>
                Add the items on this menu
              </span>
            }
            tag="Menu"
          >
            <p className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
              <Check className="h-4 w-4 text-lime-600" strokeWidth={3} /> 24 dishes added in 4 categories
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                [FOOD.doubleSmash, "Double Smash", "Rs 1,150"],
                [FOOD.onionRings, "Onion Rings", "Rs 450"],
                [FOOD.chickenWings, "Hot Wings", "Rs 790"],
              ].map(([src, name, price]) => (
                <span key={name} className="rounded-xl bg-white p-1.5 ring-1 ring-zinc-200">
                  <Pic size={160} src={src} className="h-14 w-full rounded-lg object-cover" />
                  <span className="mt-1 block truncate text-[10px] font-semibold">{name}</span>
                  <span className="block text-[10px] text-zinc-500">{price}</span>
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-zinc-500">Check them over, then publish when you’re happy.</p>
          </Answer>

          <Answer className="lg:col-span-7" question="Put 10% off fries tonight, and mark the Sundae sold out" tag="Actions">
            <p className="text-sm text-zinc-700">Done. Both changes are live on your store.</p>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-zinc-200">
                <Pic src={FOOD.fries} className="h-11 w-11 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold">Crispy Fries</span>
                  <span className="block text-[10px] text-zinc-500">
                    <s>Rs 500</s> <b className="font-semibold text-zinc-900">Rs 450</b> · until 11 pm
                  </span>
                </span>
                <span className="rounded-full bg-lime-100 px-2 py-0.5 text-[9px] font-bold text-lime-800">−10%</span>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-white p-2.5 ring-1 ring-zinc-200">
                <Pic src={FOOD.sundae} className="h-11 w-11 rounded-lg object-cover grayscale" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold">Sundae</span>
                  <span className="block text-[10px] text-zinc-500">Hidden from tonight’s menu</span>
                </span>
                <span className="relative h-4 w-7 shrink-0 rounded-full bg-zinc-200">
                  <span className="absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white shadow" />
                </span>
              </div>
            </div>
          </Answer>
        </div>
      </div>
    </section>
  );
}

/** One question and the assistant's answer, as a card. */
function Answer({
  question,
  tag,
  className = "",
  children,
}: {
  question: React.ReactNode;
  tag: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <article className={`flex flex-col rounded-3xl bg-[#F6F6F7] p-2 ring-1 ring-zinc-200 ${className}`}>
      <div className="flex items-center justify-between gap-3 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-zinc-900">
          <span className="shrink-0 text-zinc-400">You:</span>
          {question}
        </div>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-500 ring-1 ring-zinc-200">{tag}</span>
      </div>
      <div className="flex-1 rounded-[1.25rem] bg-white p-4 shadow-[0_12px_30px_-22px_rgba(24,24,27,0.4)]">
        <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-lime-700">
          <Sparkles className="h-3 w-3" /> Plato
        </p>
        {children}
      </div>
    </article>
  );
}

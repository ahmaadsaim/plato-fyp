"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { DarkBackdrop, trackCursorGlow } from "@/components/ui/DarkBackdrop";
import { SectionHeading } from "./shared";

type Cycle = "monthly" | "annual";

const PLANS = [
  {
    name: "Starter",
    blurb: "Everything to open one restaurant online.",
    monthly: 0,
    annual: 0,
    cta: "Start for free",
    features: [
      "1 store with its own web address",
      "All 15 store designs",
      "Online ordering & checkout",
      "Live order board & tracking",
      "Cash on delivery and WhatsApp orders",
    ],
  },
  {
    name: "Growth",
    blurb: "For busy kitchens that want the AI doing the busywork.",
    monthly: 29,
    annual: 23,
    cta: "Try Growth free",
    featured: true,
    features: [
      "Everything in Starter",
      "AI menu import from photos",
      "AI assistant for sales and orders",
      "AI themes from a reference picture",
      "Order emails from your own address",
      "Card payments",
    ],
  },
  {
    name: "Multi-store",
    blurb: "For groups running several brands or branches.",
    monthly: 79,
    annual: 63,
    cta: "Start with Multi-store",
    features: ["Everything in Growth", "Up to 5 stores on one login", "Separate menus, designs and orders", "Shared image library", "Priority support"],
  },
];

const INCLUDED = ["0% commission", "Your own web address", "Mobile-ready storefront", "Order tracking link", "Image library", "Cancel any time"];

export function PricingPlans() {
  const [cycle, setCycle] = useState<Cycle>("annual");

  return (
    <section id="pricing" className="py-24 md:py-28 px-5">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <SectionHeading
            align="left"
            eyebrow="Pricing"
            title="Simple plans. No commission. Ever."
            text="Start free and upgrade when you want the AI tools. Every order you take is yours to keep."
          />
          <div role="group" aria-label="Billing period" className="shrink-0 self-start md:self-auto inline-flex rounded-full border border-zinc-200 bg-white p-1">
            {(["monthly", "annual"] as const).map((value) => (
              <button
                key={value}
                type="button"
                data-texture-disabled
                aria-pressed={cycle === value}
                onClick={() => setCycle(value)}
                className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  cycle === value ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {value === "monthly" ? "Monthly" : "Yearly"}
                {value === "annual" && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${cycle === value ? "bg-lime-400 text-zinc-900" : "bg-lime-100 text-lime-800"}`}>
                    −20%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 overflow-hidden rounded-[1.75rem] border border-zinc-200 bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-3">
            {PLANS.map((plan, i) => {
              const price = cycle === "annual" ? plan.annual : plan.monthly;
              const dark = !!plan.featured;
              return (
                <article
                  key={plan.name}
                  onPointerMove={dark ? trackCursorGlow : undefined}
                  className={`relative isolate flex flex-col p-7 sm:p-9 ${dark ? "group/glow text-white" : ""} ${
                    i > 0 && !dark ? "border-t lg:border-t-0 lg:border-l border-zinc-200" : ""
                  }`}
                >
                  {dark && <DarkBackdrop glowSize={260} />}
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold uppercase tracking-[0.14em]">{plan.name}</h3>
                    {dark && <span className="rounded-full bg-lime-400 px-2.5 py-0.5 text-[11px] font-bold text-zinc-900">Most popular</span>}
                  </div>

                  <p className="mt-6 flex items-baseline gap-1">
                    <span className="text-6xl font-semibold tracking-[-0.04em]">${price}</span>
                    <span className={`text-sm ${dark ? "text-zinc-400" : "text-zinc-500"}`}>/ month</span>
                  </p>
                  <p className={`mt-1.5 h-4 text-xs ${dark ? "text-zinc-500" : "text-zinc-400"}`}>
                    {price === 0 ? "Free forever" : cycle === "annual" ? `Billed $${price * 12} yearly` : "Billed monthly"}
                  </p>
                  <p className={`mt-5 text-sm leading-relaxed ${dark ? "text-zinc-300" : "text-zinc-600"}`}>{plan.blurb}</p>

                  <ul className={`mt-6 flex-1 space-y-3 text-sm ${dark ? "text-zinc-300" : "text-zinc-600"}`}>
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${dark ? "bg-lime-400 text-zinc-900" : "bg-zinc-900 text-lime-400"}`}>
                          <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/signup"
                    className={`mt-8 inline-flex w-full items-center justify-center rounded-full py-3 text-sm font-semibold transition-colors ${
                      dark ? "bg-lime-400 text-zinc-900 hover:bg-lime-300" : "border border-zinc-300 text-zinc-900 hover:bg-zinc-900 hover:text-white hover:border-zinc-900"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-6 border-t border-zinc-200 bg-[#FAFAFA] px-7 py-5">
            <p className="shrink-0 text-sm font-semibold text-zinc-900">Every plan includes</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {INCLUDED.map((item) => (
                <li key={item} className="flex items-center gap-1.5 text-sm text-zinc-600">
                  <Check className="h-3.5 w-3.5 text-lime-600" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

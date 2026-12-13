"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";
import { PLANS, INCLUDED, planPrice, type BillingCycle, type PlanId } from "@/lib/plans";

const EASE = [0.22, 1, 0.36, 1] as const;
const SLIDE = { type: "spring", stiffness: 380, damping: 34 } as const;

interface PlanSelectProps {
  planId: PlanId;
  cycle: BillingCycle;
  onPlanChange: (id: PlanId) => void;
  onCycleChange: (cycle: BillingCycle) => void;
}

/** Monthly / yearly switch with a pill that slides between the two. */
export function CycleToggle({ cycle, onChange }: { cycle: BillingCycle; onChange: (c: BillingCycle) => void }) {
  return (
    <div role="group" aria-label="Billing period" className="inline-flex rounded-full bg-zinc-100 p-1">
      {(["monthly", "annual"] as const).map((value) => {
        const active = cycle === value;
        return (
          <button
            key={value}
            type="button"
            data-texture-disabled
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-300 cursor-pointer ${
              active ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {active && <motion.span layoutId="cycle-pill" transition={SLIDE} className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-zinc-200" />}
            <span className="relative">{value === "monthly" ? "Monthly" : "Yearly"}</span>
            {value === "annual" && <span className="relative rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-bold text-zinc-900">−20%</span>}
          </button>
        );
      })}
    </div>
  );
}

/** A number that rolls up or down when it changes. */
function RollingNumber({ value }: { value: number }) {
  return (
    <span className="relative inline-flex overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The plans as a list; the chosen one turns dark and opens to show what it includes. */
export function PlanSelect({ planId, cycle, onPlanChange, onCycleChange }: PlanSelectProps) {
  return (
    <div className="space-y-5">
      <CycleToggle cycle={cycle} onChange={onCycleChange} />

      <div role="radiogroup" aria-label="Plan" className="space-y-3">
        {PLANS.map((plan, i) => {
          const selected = plan.id === planId;
          const price = planPrice(plan, cycle);
          return (
            <motion.button
              key={plan.id}
              type="button"
              role="radio"
              aria-checked={selected}
              data-texture-disabled
              onClick={() => onPlanChange(plan.id)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.45, delay: 0.06 * i, ease: EASE }}
              className={`relative isolate block w-full overflow-hidden rounded-[1.4rem] p-5 text-left transition-colors duration-300 cursor-pointer ${
                selected ? "text-white" : "bg-white ring-1 ring-zinc-200 hover:ring-zinc-300"
              }`}
            >
              {selected && (
                <motion.span
                  layoutId="plan-highlight"
                  transition={SLIDE}
                  aria-hidden="true"
                  className={`absolute inset-0 -z-10 rounded-[1.4rem] shadow-[0_24px_50px_-24px_rgba(0,0,0,0.6)] ${DARK_SURFACE}`}
                />
              )}

              <div className="flex items-center gap-4">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                    selected ? "bg-lime-400 text-zinc-900" : "ring-2 ring-inset ring-zinc-300"
                  }`}
                >
                  <AnimatePresence>
                    {selected && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
                        <Check className="h-3 w-3" strokeWidth={3.5} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold tracking-tight">{plan.name}</span>
                    {plan.featured && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors duration-300 ${selected ? "bg-lime-400 text-zinc-900" : "bg-lime-100 text-lime-800"}`}>
                        Most popular
                      </span>
                    )}
                  </span>
                  <span className={`mt-0.5 block text-[13px] transition-colors duration-300 ${selected ? "text-zinc-400" : "text-zinc-500"}`}>{plan.blurb}</span>
                </span>

                <span className="shrink-0 text-right">
                  <span className="flex items-baseline justify-end gap-0.5">
                    <span className="text-3xl font-semibold tracking-[-0.04em] tabular-nums">
                      $<RollingNumber value={price} />
                    </span>
                    <span className={`text-xs ${selected ? "text-zinc-400" : "text-zinc-500"}`}>/mo</span>
                  </span>
                  <span className={`block text-[11px] ${selected ? "text-zinc-500" : "text-zinc-400"}`}>
                    {price === 0 ? "Free forever" : cycle === "annual" ? `$${price * 12} a year` : "Billed monthly"}
                  </span>
                </span>
              </div>

              <AnimatePresence initial={false}>
                {selected && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="grid grid-cols-1 gap-x-5 gap-y-2 overflow-hidden pl-9 text-[13px] text-zinc-300 sm:grid-cols-2"
                  >
                    {plan.features.map((feature, f) => (
                      <motion.li
                        key={feature}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + f * 0.035 }}
                        className={`flex items-start gap-2 ${f === 0 ? "sm:mt-4 mt-4" : f === 1 ? "sm:mt-4" : ""}`}
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-400" strokeWidth={3} />
                        {feature}
                      </motion.li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {INCLUDED.map((item) => (
          <li key={item} className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Check className="h-3.5 w-3.5 text-lime-600" strokeWidth={2.5} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

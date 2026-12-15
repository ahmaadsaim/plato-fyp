"use client";

import React, { useRef } from "react";
import { animate, motion } from "framer-motion";
import { CreditCard, ShieldCheck, User, CalendarDays, KeyRound } from "lucide-react";
import type { BillingCycle, Plan } from "@/lib/plans";
import { amountDueToday, planPrice } from "@/lib/plans";
import { PlatoCard } from "./PlatoCard";
import { Field } from "./Field";
import { BrandLogo } from "./BrandLogo";
import { cardLength, cvcLength, detectBrand, formatExpiry, groupDigits, type CardBrand } from "./cardFormat";
import type { CardForm } from "./useCardForm";

export const CHECKOUT_FORM_ID = "plato-checkout";

export interface PaymentReceipt {
  brand: CardBrand;
  last4: string;
  amount: number;
}

interface CheckoutStepProps {
  form: CardForm;
  plan: Plan;
  cycle: BillingCycle;
  storeName: string;
  onChangePlan: () => void;
  onPay: (receipt: PaymentReceipt) => void;
}

/**
 * Card fields and the order. The card itself lives in the side rail on wide screens; narrow
 * screens show it here, above the fields.
 */
export function CheckoutStep({ form, plan, cycle, storeName, onChangePlan, onPay }: CheckoutStepProps) {
  const fieldsRef = useRef<HTMLFieldSetElement>(null);
  const { digits, name, expiry, cvc, brand, errors, status } = form;
  const due = amountDueToday(plan, cycle);
  const busy = status !== "idle";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found = form.validate();
    form.setErrors(found);
    if (Object.keys(found).length) {
      if (fieldsRef.current) animate(fieldsRef.current, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.45 });
      return;
    }
    form.setFocus(null);
    form.setStatus("processing");
    // A short pause stands in for the payment provider; only the brand and last four digits go further.
    window.setTimeout(() => {
      form.setStatus("approved");
      window.setTimeout(() => onPay({ brand, last4: digits.slice(-4), amount: due }), 900);
    }, 1500);
  };

  const focusHandlers = (key: "number" | "name" | "expiry" | "cvc") => ({
    onFocus: () => form.setFocus(key),
    onBlur: () => form.setFocus(null),
  });

  return (
    <form id={CHECKOUT_FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="lg:hidden rounded-[1.6rem] bg-zinc-950 px-4 py-7">
        <PlatoCard digits={digits} name={name} expiry={expiry} cvc={cvc} brand={brand} focus={form.focus} status={status} />
      </div>

      <fieldset ref={fieldsRef} disabled={busy} className="space-y-5">
        <Field
          id="card-number"
          label="Card number"
          icon={<CreditCard className="h-4 w-4" />}
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          value={groupDigits(digits, brand)}
          error={errors.number}
          {...focusHandlers("number")}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "");
            form.setDigits(raw.slice(0, cardLength(detectBrand(raw))));
            form.clearError("number");
          }}
          className="font-mono tracking-wider"
          trailing={
            brand !== "unknown" ? (
              <motion.span key={brand} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} className="flex">
                <BrandLogo brand={brand} className="h-6 w-10 drop-shadow-sm" />
              </motion.span>
            ) : undefined
          }
        />

        <Field
          id="card-name"
          label="Name on card"
          icon={<User className="h-4 w-4" />}
          autoComplete="cc-name"
          placeholder="Ayesha Khan"
          value={name}
          maxLength={26}
          error={errors.name}
          {...focusHandlers("name")}
          onChange={(e) => {
            form.setName(e.target.value.replace(/[^a-zA-Z .'-]/g, ""));
            form.clearError("name");
          }}
        />

        <div className="grid grid-cols-2 gap-4">
          <Field
            id="card-expiry"
            label="Expiry"
            icon={<CalendarDays className="h-4 w-4" />}
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={expiry}
            error={errors.expiry}
            {...focusHandlers("expiry")}
            onChange={(e) => {
              const typed = e.target.value;
              // Let backspace remove the slash instead of re-adding it.
              form.setExpiry(typed.length < expiry.length && expiry.endsWith("/") ? typed.replace("/", "") : formatExpiry(typed));
              form.clearError("expiry");
            }}
            className="font-mono"
          />
          <Field
            id="card-cvc"
            label="CVC"
            icon={<KeyRound className="h-4 w-4" />}
            hint={brand === "amex" ? "4 on front" : "3 on back"}
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder={brand === "amex" ? "1234" : "123"}
            value={cvc}
            error={errors.cvc}
            {...focusHandlers("cvc")}
            onChange={(e) => {
              form.setCvc(e.target.value.replace(/\D/g, "").slice(0, cvcLength(brand)));
              form.clearError("cvc");
            }}
            className="font-mono"
          />
        </div>
      </fieldset>

      {/* The order, as a receipt */}
      <div className="relative rounded-2xl bg-zinc-50 ring-1 ring-zinc-200">
        <div className="space-y-3 p-5 text-sm">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Order</p>
            <button type="button" onClick={onChangePlan} disabled={busy} className="text-xs font-semibold text-lime-700 hover:underline cursor-pointer disabled:opacity-40">
              Change plan
            </button>
          </div>
          <Row label={`Plato ${plan.name} · ${cycle === "annual" ? "Yearly" : "Monthly"}`} value={`$${planPrice(plan, cycle)}/mo`} />
          <Row label="Store" value={storeName} plain />
          {cycle === "annual" && <Row label="Yearly saving" value={`−$${(plan.monthly - plan.annual) * 12}`} accent />}
        </div>
        <div className="flex items-end justify-between border-t border-dashed border-zinc-300 px-5 py-4">
          <span className="text-sm font-semibold text-zinc-900">Due today</span>
          <span className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">${due}.00</span>
        </div>
        {/* Ticket notches */}
        <span aria-hidden="true" className="absolute -left-2 bottom-[3.9rem] h-4 w-4 rounded-full bg-white ring-1 ring-zinc-200 [clip-path:inset(0_0_0_50%)]" />
        <span aria-hidden="true" className="absolute -right-2 bottom-[3.9rem] h-4 w-4 rounded-full bg-white ring-1 ring-zinc-200 [clip-path:inset(0_50%_0_0)]" />
      </div>

      <p className="flex items-start gap-2 text-xs text-zinc-500">
        <ShieldCheck className="h-4 w-4 shrink-0 text-lime-600" />
        Card details are checked in your browser and are not stored by Plato. Cancel any time from General Settings.
      </p>
    </form>
  );
}

function Row({ label, value, accent, plain }: { label: string; value: string; accent?: boolean; plain?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${accent ? "text-lime-700" : "text-zinc-600"}`}>
      <span className="truncate">{label}</span>
      <span className={`shrink-0 truncate max-w-[55%] text-right ${accent ? "" : "font-medium text-zinc-800"} ${plain ? "" : "font-mono tabular-nums"}`}>{value}</span>
    </div>
  );
}

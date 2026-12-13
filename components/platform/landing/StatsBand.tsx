import React from "react";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";

/** Hairlines between the four facts: a 2×2 grid on small screens, one row from lg up. */
const DIVIDERS = ["", "border-l", "border-t lg:border-t-0 lg:border-l", "border-t border-l lg:border-t-0"];

const KITCHENS = [
  { src: FOOD.doubleSmash, label: "Burger joints", note: "Smash, stacks & combos" },
  { src: FOOD.friedChicken, label: "Fast food", note: "Fried chicken, wraps & deals" },
  { src: FOOD.croissants, label: "Bakeries & cafés", note: "Cakes, coffee & bakes" },
  { src: FOOD.sundae, label: "Dessert bars", note: "Shakes, sundaes & more" },
  { src: FOOD.saladBowl, label: "Healthy kitchens", note: "Bowls, greens & plant-based" },
  { src: FOOD.biryani, label: "Cloud kitchens", note: "Delivery-only brands" },
];

const FACTS = [
  { value: "2 min", label: "to a live ordering site" },
  { value: "15", label: "designs made for food" },
  { value: "0%", label: "commission, every plan" },
  { value: "24/7", label: "your store takes orders" },
];

/** The kinds of restaurants Plato is made for, as photo tiles, with four plain numbers underneath. */
export function StatsBand() {
  return (
    <section className="px-5 pt-16 pb-8 md:pt-24">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-zinc-900">
            Built for every kind of kitchen<span className="text-lime-500">.</span>
          </h2>
          <p className="max-w-sm text-sm text-zinc-500 leading-relaxed">
            From a single food cart to a group of branches, Plato fits the way you already cook and sell.
          </p>
        </div>

        <ul className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {KITCHENS.map(({ src, label, note }) => (
            <li key={label} className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-zinc-200">
              <Pic size={256} src={src} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-4">
                <span className="block text-sm font-semibold text-white">{label}</span>
                <span className="mt-0.5 block text-[11px] text-zinc-300">{note}</span>
              </span>
            </li>
          ))}
        </ul>

        <dl className={`mt-3 grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-3xl ${DARK_SURFACE}`}>
          {FACTS.map(({ value, label }, i) => (
            <div key={label} className={`flex items-baseline gap-3 border-white/10 px-6 py-5 ${DIVIDERS[i]}`}>
              <dt className="sr-only">{label}</dt>
              <dd className="text-2xl sm:text-3xl font-semibold tracking-[-0.04em] text-lime-400">{value}</dd>
              <dd className="text-xs sm:text-sm text-zinc-400 leading-snug">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

import React from "react";
import { Pic } from "./Pic";

const KITCHENS = [
  { src: "/double-cheeseburger.png", label: "Burger joints", note: "Smash, stacks & combos" },
  { src: "/crispy-fries.jpg", label: "Fast food", note: "Sides, wraps & deals" },
  { src: "/classic-cheesecake.png", label: "Bakeries & cafés", note: "Cakes, coffee & bakes" },
  { src: "/ice-cream-sundae.png", label: "Dessert bars", note: "Shakes, sundaes & more" },
  { src: "/veggie-burger.png", label: "Healthy kitchens", note: "Bowls, greens & plant-based" },
  { src: "/refreshing-cola.png", label: "Cloud kitchens", note: "Delivery-only brands" },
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

        <dl className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-3xl bg-zinc-800">
          {FACTS.map(({ value, label }) => (
            <div key={label} className="flex items-baseline gap-3 bg-zinc-900 px-6 py-5">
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

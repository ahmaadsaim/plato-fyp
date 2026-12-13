"use client";

import React from "react";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";
import { Check } from "lucide-react";
import { SectionHeading } from "./shared";
import { ORDER_STATUS_STYLE } from "./DashboardMockups";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";

const STEPS = [
  {
    title: "Name your restaurant",
    text: "Plato creates your store the moment you name it, with its own web address ready to share.",
    time: "10 seconds",
    Picture: NamePicture,
  },
  {
    title: "Snap your menu",
    text: "Upload a photo or PDF of your menu card. The AI reads every dish, price and category for you to check.",
    time: "1 minute",
    Picture: MenuPicture,
  },
  {
    title: "Pick a design",
    text: "Choose a design made for food, or let the AI build one from a picture you love. Change it any time.",
    time: "30 seconds",
    Picture: DesignPicture,
  },
  {
    title: "Share your link, take orders",
    text: "Post it on Instagram, WhatsApp or Google. Orders land on your dashboard the second they’re placed.",
    time: "Right away",
    Picture: OrdersPicture,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 md:py-28 px-5">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <SectionHeading
            align="left"
            eyebrow="How it works"
            title="From paper menu to first order in four steps"
            text="No developer, no app to install, no hardware. If you can take a photo of your menu, you can open online."
          />
          <p className="shrink-0 inline-flex items-center gap-2 self-start md:self-auto rounded-full bg-zinc-900 px-4 py-2 text-sm font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-lime-400" />
            About 2 minutes, start to finish
          </p>
        </div>

        <ol className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-5">
          {STEPS.map(({ title, text, time, Picture }, i) => (
            <li key={title} className="flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white">
              <div aria-hidden="true" className="m-2 flex h-[270px] items-center justify-center overflow-hidden rounded-[1.25rem] bg-zinc-100 bg-[radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:16px_16px] p-5">
                <Picture />
              </div>
              <div className="flex items-start gap-4 p-6 pt-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime-400 text-sm font-bold text-zinc-900">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-lg font-semibold tracking-tight text-zinc-900">{title}</h3>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-500">{time}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">{text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function NamePicture() {
  return (
    <div className="w-full max-w-xs rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold tracking-tight">Create your store</p>
      <p className="mt-4 text-[10px] font-semibold text-zinc-500">Restaurant name</p>
      <p className="mt-1 rounded-xl border-2 border-lime-500 px-3 py-2 text-sm font-semibold">
        Plato Kitchen<span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-zinc-900" />
      </p>
      <p className="mt-3 text-[10px] font-semibold text-zinc-500">Your web address</p>
      <p className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-100 px-3 py-2 font-mono text-xs text-lime-700">
        <Check className="h-3.5 w-3.5 text-lime-600" strokeWidth={3} />
        plato-kitchen.plato.app
      </p>
    </div>
  );
}

function MenuPicture() {
  const dishes = [
    [FOOD.classicBurger, "Classic Smash", "Rs 990"],
    [FOOD.friedChicken, "Fried Chicken", "Rs 890"],
    [FOOD.loadedFries, "Loaded Fries", "Rs 650"],
    [FOOD.chocolateCake, "Chocolate Cake", "Rs 550"],
  ];
  return (
    <div className="flex w-full items-center justify-center gap-4">
      <div className="relative h-52 w-36 shrink-0 -rotate-6 overflow-hidden rounded-xl bg-white p-4 shadow-md">
        <p className="text-center text-[10px] font-black tracking-[0.3em]">MENU</p>
        <div className="mt-3 space-y-2.5">
          {[80, 60, 90, 70, 55, 75, 65].map((w, i) => (
            <span key={i} className="flex justify-between gap-2">
              <span className="h-1.5 rounded bg-zinc-200" style={{ width: `${w * 0.7}%` }} />
              <span className="h-1.5 w-4 rounded bg-zinc-300" />
            </span>
          ))}
        </div>
        {/* Moved with a transform, not `top`, so the sweep never makes the page lay itself out again. */}
        <span className="landing-scan pointer-events-none absolute inset-0">
          <span className="block h-10 bg-gradient-to-b from-transparent via-lime-400/40 to-transparent" />
        </span>
      </div>
      <div className="w-48 space-y-1.5 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-sm">
        <p className="flex items-center justify-between px-1 pb-1 text-[10px] font-semibold">
          Found 24 dishes
          <span className="rounded-full bg-lime-100 px-1.5 py-0.5 text-[9px] font-bold text-lime-800">AI</span>
        </p>
        {dishes.map(([src, name, price]) => (
          <div key={name} className="flex items-center gap-2 rounded-lg bg-zinc-50 px-1.5 py-1">
            <Pic src={src} className="h-7 w-7 rounded-md object-cover" />
            <span className="flex-1 text-[10px] font-semibold">{name}</span>
            <span className="text-[10px] font-semibold text-zinc-500">{price}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DesignPicture() {
  const swatches = [
    ["#E4572E", "#FFF8EC"],
    ["#5B7F5A", "#F4EFE6"],
    ["#10B981", "#0F172A"],
    ["#8C6A43", "#FBF8F3"],
  ];
  return (
    <div className="flex w-full items-center justify-center gap-4">
      <div className="w-52 overflow-hidden rounded-2xl border border-zinc-200 bg-[#FFF8EC] shadow-sm">
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="flex items-center gap-1.5 text-[11px] font-black tracking-tight text-zinc-900">
            <span className="flex h-5 items-center rounded-full bg-[#E4572E] px-1.5 text-white">
              <PlatoWordmark className="h-2.5 w-auto" />
            </span>
            Plato Kitchen
          </span>
          <span className="rounded-full bg-[#E4572E] px-2 py-0.5 text-[8px] font-bold text-white">Order</span>
        </div>
        <div className="mx-2.5 rounded-xl bg-[#E4572E] p-3 text-white">
          <p className="text-[8px] font-bold uppercase tracking-widest opacity-80">Today only</p>
          <p className="text-sm font-black leading-tight">Smash Deal</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-2.5">
          {[FOOD.burgerAndFries, FOOD.chickenWings].map((src) => (
            <Pic size={160} key={src} src={src} className="h-14 w-full rounded-lg object-cover" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {swatches.map((colors, i) => (
          <span
            key={colors[0]}
            className={`flex overflow-hidden rounded-lg bg-white p-1 ${i === 0 ? "ring-2 ring-zinc-900" : "ring-1 ring-zinc-200"}`}
          >
            {colors.map((c) => <span key={c} className="h-7 w-5" style={{ backgroundColor: c }} />)}
          </span>
        ))}
      </div>
    </div>
  );
}

function OrdersPicture() {
  const orders = [
    { no: "#1049", who: "Ayesha M. · Card", total: "Rs 1,840", status: "New" },
    { no: "#1048", who: "Hamza R. · Cash on delivery", total: "Rs 2,340", status: "Accepted" },
    { no: "#1047", who: "Sara K. · WhatsApp", total: "Rs 890", status: "Preparing" },
  ];
  return (
    <div className="w-full max-w-sm space-y-2">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-500" />
        </span>
        Live orders
      </p>
      {orders.map((o, i) => (
        <div
          key={o.no}
          className={`flex items-center justify-between rounded-xl border bg-white px-3.5 py-2.5 ${i === 0 ? "border-lime-400 shadow-md" : "border-zinc-200"}`}
        >
          <span>
            <span className="block text-xs font-semibold">Order {o.no} · {o.total}</span>
            <span className="block text-[10px] text-zinc-500">{o.who}</span>
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ORDER_STATUS_STYLE[o.status]}`}>{o.status}</span>
        </div>
      ))}
    </div>
  );
}

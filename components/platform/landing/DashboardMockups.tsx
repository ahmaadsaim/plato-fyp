"use client";

import React from "react";
import { Pic } from "./Pic";
import {
  ChartNoAxesColumn,
  House,
  Images,
  type LucideIcon,
  Package,
  Palette,
  Plug,
  Store,
  ChevronDown,
} from "lucide-react";
import { DarkBackdrop } from "@/components/ui/DarkBackdrop";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";

/** Pictures of the dashboard for the landing page. Same chrome, same colours, made-up data. */

/** A made-up restaurant for the pictures. */
export const SAMPLE_STORE = "Ember Kitchen";

/**
 * A small Plato window for the landing page pictures: the dashboard's dark bar with the Plato logo on top,
 * an optional label on the right, and the light dashboard background below.
 */
export function MockWindow({
  label,
  children,
  className = "",
  bodyClassName = "p-4",
}: {
  label?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`select-none overflow-hidden rounded-2xl bg-[#F6F6F7] text-left text-zinc-900 ring-1 ring-zinc-900/10 ${className}`}
    >
      <div className="relative isolate flex h-9 items-center justify-between px-3.5">
        <DarkBackdrop />
        <PlatoWordmark className="h-4 w-auto text-lime-400" />
        {label && <span className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-300">{label}</span>}
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

const SIDEBAR: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "home", label: "Home", icon: House },
  { key: "products", label: "Products", icon: Package },
  { key: "sales", label: "Sales", icon: ChartNoAxesColumn },
  { key: "images", label: "Image Library", icon: Images },
  { key: "theme", label: "Theme & Design", icon: Palette },
  { key: "details", label: "Store Details", icon: Store },
  { key: "integrations", label: "Integrations", icon: Plug },
];

function DashboardFrame({ active, children }: { active: string; children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="@container select-none overflow-hidden rounded-2xl bg-[#F6F6F7] text-zinc-900 text-left">
      <div className="relative isolate h-11 flex items-center justify-between px-4">
        <DarkBackdrop />
        <PlatoWordmark className="h-5 w-auto text-lime-400" />
        <span className="flex items-center gap-1.5 text-[10px] font-semibold text-white">
          {SAMPLE_STORE}
          <ChevronDown className="h-3 w-3 text-zinc-400" />
        </span>
      </div>
      <div className="flex h-[300px] @lg:h-[380px]">
        <nav className="hidden @lg:flex w-36 shrink-0 flex-col gap-0.5 border-r border-zinc-200 bg-white p-2 pt-3">
          {SIDEBAR.map(({ key, label, icon: Icon }) => {
            const on = key === active;
            return (
              <span
                key={key}
                className={`flex items-center gap-2 rounded-lg p-1 text-[10px] font-semibold ${on ? "bg-zinc-100 text-zinc-900" : "text-zinc-500"}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-md ${on ? "bg-zinc-900 text-lime-400" : "text-zinc-400"}`}>
                  <Icon className="h-3 w-3" strokeWidth={1.75} />
                </span>
                {label}
              </span>
            );
          })}
        </nav>
        <div className="min-w-0 flex-1 overflow-hidden p-4 @lg:p-5">{children}</div>
      </div>
    </div>
  );
}

export function HomeMockup() {
  const cards = [
    { title: "Add something to sell", img: "/classic-beef-burger.png", action: "Add product" },
    { title: "Import your menu card", img: null, action: "Upload menu card" },
    { title: "Choose your store design", img: null, action: "Choose theme" },
  ];
  return (
    <DashboardFrame active="home">
      <p className="mt-2 text-center text-base @lg:text-lg font-semibold tracking-tight leading-snug">
        Welcome back, Sam
        <br />
        Let’s set up{" "}
        <span className="underline decoration-dotted decoration-2 underline-offset-4 decoration-zinc-400">{SAMPLE_STORE}</span>
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ["Today’s orders", "38"],
          ["Revenue today", "Rs 21,400"],
          ["Store", "Open"],
        ].map(([label, value], i) => (
          <div key={label} className="rounded-xl border border-zinc-200 bg-white px-2.5 py-2">
            <p className="text-[8px] font-semibold text-zinc-500">{label}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold tracking-tight">
              {i === 2 && <span className="h-1.5 w-1.5 rounded-full bg-lime-500" />}
              {value}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-5 mb-2 text-[10px] font-semibold">Start building your store</p>
      <div className="grid grid-cols-3 gap-2">
        {cards.map((card, i) => (
          <div key={card.title} className="rounded-xl border border-zinc-200 bg-white p-1">
            <div className="relative flex h-14 @lg:h-20 items-center justify-center overflow-hidden rounded-lg bg-zinc-100">
              {i === 0 && <Pic src={card.img!} className="h-12 w-12 @lg:h-16 @lg:w-16 rounded-lg object-cover -rotate-6" />}
              {i === 1 && (
                <span className="h-12 @lg:h-16 w-10 @lg:w-14 -rotate-6 rounded bg-white p-1.5 shadow-sm space-y-1">
                  {[80, 60, 90, 70].map((w) => (
                    <span key={w} className="flex justify-between gap-1">
                      <span className="h-1 rounded bg-zinc-200" style={{ width: `${w / 1.7}%` }} />
                      <span className="h-1 w-2 rounded bg-lime-300" />
                    </span>
                  ))}
                </span>
              )}
              {i === 2 && (
                <span className="flex items-center gap-1.5 rounded-lg bg-white p-1.5 shadow-sm">
                  <span className="flex flex-col gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
                    <span className="h-2.5 w-2.5 rounded-sm bg-lime-500" />
                    <span className="h-2.5 w-2.5 rounded-sm bg-zinc-800" />
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-[10px] font-bold text-white">Aa</span>
                </span>
              )}
            </div>
            <p className="px-1 pt-1.5 text-[9px] font-semibold leading-tight">{card.title}</p>
            <span className="m-1 mt-1.5 inline-block rounded-full border border-zinc-200 px-1.5 py-0.5 text-[8px] font-semibold">
              {card.action}
            </span>
          </div>
        ))}
      </div>
    </DashboardFrame>
  );
}

export const ORDER_STATUS_STYLE: Record<string, string> = {
  New: "bg-lime-100 text-lime-800",
  Accepted: "bg-sky-100 text-sky-800",
  Preparing: "bg-amber-100 text-amber-800",
  Ready: "bg-violet-100 text-violet-800",
  "On the way": "bg-orange-100 text-orange-800",
  Completed: "bg-zinc-100 text-zinc-600",
};

export function SalesMockup() {
  const bars = [42, 58, 49, 71, 64, 88, 76];
  const orders = [
    { no: "#1048", name: "Hamza R.", items: "2× Double Smash, Fries", total: "Rs 2,340", status: "New", pay: "Cash on delivery" },
    { no: "#1047", name: "Sara K.", items: "Crispy Chicken Burger", total: "Rs 890", status: "Preparing", pay: "Card" },
    { no: "#1046", name: "Bilal A.", items: "Family Deal, 2× Cola", total: "Rs 3,150", status: "On the way", pay: "WhatsApp order" },
  ];
  return (
    <DashboardFrame active="sales">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm @lg:text-base font-semibold tracking-tight">Sales</p>
          <p className="text-[9px] text-zinc-500">{SAMPLE_STORE} · updates live</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-white border border-zinc-200 px-2 py-0.5 text-[9px] font-semibold text-zinc-600">
          <span className="h-1.5 w-1.5 rounded-full bg-lime-500" /> Live
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 @lg:grid-cols-4 gap-2">
        {[
          ["Revenue", "Rs 184,250"],
          ["Orders", "312"],
          ["Average order", "Rs 590"],
          ["Waiting for you", "4"],
        ].map(([label, value], i) => (
          <div key={label} className={`rounded-xl border p-2 ${i === 3 ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white"}`}>
            <p className={`text-[8px] font-semibold ${i === 3 ? "text-zinc-400" : "text-zinc-500"}`}>{label}</p>
            <p className={`mt-0.5 text-xs @lg:text-sm font-semibold tracking-tight ${i === 3 ? "text-lime-400" : ""}`}>{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-5 gap-2">
        <div className="col-span-2 rounded-xl border border-zinc-200 bg-white p-2">
          <p className="text-[9px] font-semibold">Last 7 days</p>
          <div className="mt-2 flex h-16 @lg:h-24 items-end gap-1">
            {bars.map((h, i) => (
              <span key={i} className={`flex-1 rounded-t ${i === 5 ? "bg-lime-500" : "bg-zinc-200"}`} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="col-span-3 rounded-xl border border-zinc-200 bg-white p-2 space-y-1.5">
          {orders.map((o) => (
            <div key={o.no} className="flex items-center gap-2 rounded-lg bg-zinc-50 px-2 py-1.5">
              <span className="text-[9px] font-bold text-zinc-400">{o.no}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[9px] font-semibold">{o.name}</span>
                <span className="block truncate text-[8px] text-zinc-500">{o.items}</span>
              </span>
              <span className="hidden @lg:block text-[9px] font-semibold">{o.total}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${ORDER_STATUS_STYLE[o.status]}`}>{o.status}</span>
            </div>
          ))}
        </div>
      </div>
    </DashboardFrame>
  );
}

export function ProductsMockup() {
  const products = [
    { img: "/double-cheeseburger.png", name: "Double Smash", cat: "Burgers", price: "Rs 1,150", on: true },
    { img: "/crispy-chicken-burger.png", name: "Crispy Chicken", cat: "Burgers", price: "Rs 890", on: true },
    { img: "/loaded-fries.png", name: "Loaded Fries", cat: "Sides", price: "Rs 650", on: true, sale: "−15%" },
    { img: "/ice-cream-sundae.png", name: "Sundae", cat: "Desserts", price: "Rs 450", on: false },
    { img: "/refreshing-cola.png", name: "Cola", cat: "Drinks", price: "Rs 180", on: true },
  ];
  return (
    <DashboardFrame active="products">
      <div className="flex items-center justify-between">
        <p className="text-sm @lg:text-base font-semibold tracking-tight">Products</p>
        <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[9px] font-bold text-white">+ Add product</span>
      </div>
      <div className="mt-2 flex gap-1.5">
        {["All", "Burgers", "Sides", "Desserts", "Drinks"].map((c, i) => (
          <span
            key={c}
            className={`rounded-full px-2 py-0.5 text-[8px] font-semibold ${i === 0 ? "bg-zinc-900 text-white" : "border border-zinc-200 bg-white text-zinc-600"}`}
          >
            {c}
          </span>
        ))}
      </div>
      <div className="mt-3 rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100">
        {products.map((p) => (
          <div key={p.name} className="flex items-center gap-2.5 px-2.5 py-1.5 @lg:py-2">
            <Pic src={p.img} className="h-7 w-7 @lg:h-8 @lg:w-8 rounded-lg object-cover bg-zinc-100" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10px] font-semibold">{p.name}</span>
              <span className="block text-[8px] text-zinc-500">{p.cat}</span>
            </span>
            {p.sale && <span className="rounded-full bg-lime-100 px-1.5 py-0.5 text-[8px] font-bold text-lime-800">{p.sale}</span>}
            <span className="w-14 text-right text-[10px] font-semibold">{p.price}</span>
            <span className={`relative h-3.5 w-6 rounded-full ${p.on ? "bg-lime-500" : "bg-zinc-200"}`}>
              <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow ${p.on ? "right-0.5" : "left-0.5"}`} />
            </span>
          </div>
        ))}
      </div>
    </DashboardFrame>
  );
}

export function ThemeMockup() {
  const themes = [
    { name: "Crunch Counter", colors: ["#E4572E", "#FFF8EC", "#1C1C21"], on: true },
    { name: "Daily Bloom", colors: ["#5B7F5A", "#F4EFE6", "#2B2B2B"] },
    { name: "Obsidian Slate", colors: ["#10B981", "#0F172A", "#E2E8F0"] },
    { name: "Maison Table", colors: ["#8C6A43", "#FBF8F3", "#1F1A17"] },
  ];
  return (
    <DashboardFrame active="theme">
      <div className="flex items-center justify-between">
        <p className="text-sm @lg:text-base font-semibold tracking-tight">Theme &amp; Design</p>
        <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[9px] font-bold text-white">Publish</span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2.5 h-[calc(100%-2.5rem)]">
        {/* Store preview */}
        <div className="col-span-3 overflow-hidden rounded-xl border border-zinc-200 bg-[#FFF8EC]">
          <div className="flex items-center justify-between px-2.5 py-2">
            <PlatoWordmark className="h-2.5 w-auto text-zinc-900" />
            <span className="flex gap-1.5">
              {[0, 1, 2].map((i) => <span key={i} className="h-1 w-5 rounded bg-zinc-300" />)}
            </span>
          </div>
          <div className="mx-2 rounded-lg bg-[#E4572E] p-2.5 text-white">
            <p className="text-[7px] font-bold uppercase tracking-widest opacity-80">Today only</p>
            <p className="text-xs font-black leading-tight">Smash Deal</p>
            <span className="mt-1.5 inline-block rounded-full bg-white px-2 py-0.5 text-[7px] font-bold text-[#E4572E]">Order now</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-2">
            {["/spicy-chicken-burger.png", "/loaded-fries.png", "/classic-cheesecake.png"].map((src) => (
              <span key={src} className="rounded-md bg-white p-1">
                <Pic size={160} src={src} className="h-8 @lg:h-12 w-full rounded object-cover" />
                <span className="mt-1 block h-1 w-3/4 rounded bg-zinc-200" />
              </span>
            ))}
          </div>
        </div>
        {/* Theme list */}
        <div className="col-span-2 space-y-1.5">
          {themes.map((theme) => (
            <div
              key={theme.name}
              className={`flex items-center gap-2 rounded-lg border bg-white p-1.5 ${theme.on ? "border-zinc-900 ring-2 ring-lime-400/60" : "border-zinc-200"}`}
            >
              <span className="flex overflow-hidden rounded">
                {theme.colors.map((c) => <span key={c} className="h-5 w-2.5" style={{ backgroundColor: c }} />)}
              </span>
              <span className="min-w-0 truncate text-[9px] font-semibold">{theme.name}</span>
            </div>
          ))}
          <div className="rounded-lg border border-dashed border-zinc-300 p-1.5 text-center text-[8px] font-semibold text-zinc-500">
            ✨ Make one from a picture
          </div>
        </div>
      </div>
    </DashboardFrame>
  );
}
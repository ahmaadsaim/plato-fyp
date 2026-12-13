import React from "react";
import { ChartNoAxesColumn, ChevronDown, Images, Mail, Package, ReceiptText, Store, type LucideIcon } from "lucide-react";
import { Eyebrow } from "./shared";
import { ORDER_STATUS_STYLE } from "./DashboardMockups";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";

/** The dashboard features as a compact bento: one large live-orders tile, smaller tiles around it, and two slim ones along the bottom. */
export function FeatureGrid() {
  return (
    <section id="features" className="py-16 md:py-20 px-5 bg-white border-y border-zinc-200">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <Eyebrow>One dashboard</Eyebrow>
            <h2 className="mt-4 text-3xl sm:text-[2.6rem] font-semibold tracking-[-0.03em] leading-[1.08] text-zinc-900">
              Everything you need
              <br className="hidden sm:block" /> to run service
            </h2>
          </div>
          <p className="max-w-sm text-base text-zinc-500 leading-relaxed">
            Orders, menu, sales, photos and email in one place, so you spend the rush cooking, not switching apps.
          </p>
        </div>

        <div aria-hidden="true" className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Live orders: the big dark tile */}
          <article className={`relative overflow-hidden rounded-3xl p-5 sm:col-span-2 lg:row-span-2 ${DARK_SURFACE}`}>
            <span className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime-400/15 blur-3xl" />
            <TileHead icon={ReceiptText} title="Live order board" text="Every order lands the moment it’s placed. Move it along in a tap." dark />
            <div className="relative mt-4 space-y-2">
              {[
                { no: "#1049", who: "Ayesha M.", items: "2× Double Smash, Cola", total: "Rs 2,480", status: "New", time: "just now" },
                { no: "#1048", who: "Hamza R.", items: "Family Deal", total: "Rs 3,150", status: "Accepted", time: "2 min" },
                { no: "#1047", who: "Sara K.", items: "Spicy Chicken, Fries", total: "Rs 1,600", status: "On the way", time: "6 min" },
              ].map((o, i) => (
                <div
                  key={o.no}
                  className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${i === 0 ? "bg-white text-zinc-900" : "bg-white/[0.06] text-white ring-1 ring-white/10"}`}
                >
                  <span className={`text-[11px] font-bold ${i === 0 ? "text-zinc-400" : "text-zinc-500"}`}>{o.no}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">
                      {o.who} · {o.total}
                    </span>
                    <span className={`block truncate text-[10px] ${i === 0 ? "text-zinc-500" : "text-zinc-400"}`}>
                      {o.items} · {o.time}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${ORDER_STATUS_STYLE[o.status]}`}>{o.status}</span>
                </div>
              ))}
            </div>
            <div className="relative mt-3 flex items-center justify-between rounded-2xl bg-lime-400 px-4 py-3 text-zinc-900">
              <span className="text-xs font-semibold">Accept order #1049</span>
              <span className="rounded-full bg-zinc-900 px-3 py-1 text-[10px] font-bold text-lime-400">Accept</span>
            </div>
          </article>

          {/* Sales */}
          <Tile className="sm:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <TileHead icon={ChartNoAxesColumn} title="Sales at a glance" text="Revenue and orders, updating live." />
              <div className="shrink-0 text-right">
                <p className="text-2xl font-semibold tracking-[-0.03em] text-zinc-900">Rs 184k</p>
                <p className="text-[11px] font-bold text-lime-600">+18% this week</p>
              </div>
            </div>
            <div className="mt-4 flex h-16 items-end gap-1.5">
              {[34, 46, 40, 58, 52, 66, 50, 62, 70, 64, 92, 78, 84, 88].map((h, i) => (
                <span key={i} className={`flex-1 rounded-t-md ${i === 10 ? "bg-lime-500" : "bg-zinc-200"}`} style={{ height: `${h}%` }} />
              ))}
            </div>
          </Tile>

          {/* Menu */}
          <Tile>
            <TileHead icon={Package} title="Menu control" text="Prices, deals, sold out." />
            <div className="mt-4 space-y-1.5">
              {[
                [FOOD.moodyBurgers, "Smash Sliders", true],
                [FOOD.friedChicken, "Fried Chicken", true],
                [FOOD.donuts, "Glazed Donuts", false],
              ].map(([src, name, on]) => (
                <div key={name as string} className="flex items-center gap-2">
                  <Pic src={src as string} alt="" className={`h-7 w-7 rounded-lg object-cover ${on ? "" : "grayscale opacity-60"}`} />
                  <span className={`min-w-0 flex-1 truncate text-[11px] font-semibold ${on ? "text-zinc-900" : "text-zinc-400 line-through"}`}>{name}</span>
                  <span className={`relative h-3.5 w-6 shrink-0 rounded-full ${on ? "bg-lime-500" : "bg-zinc-200"}`}>
                    <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white shadow ${on ? "right-0.5" : "left-0.5"}`} />
                  </span>
                </div>
              ))}
            </div>
          </Tile>

          {/* Photos */}
          <Tile>
            <TileHead icon={Images} title="Image library" text="Upload once, use anywhere." />
            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {[FOOD.classicBurger, FOOD.pepperoniPizza, FOOD.sushiPlatter, FOOD.butterChicken, FOOD.ramen, FOOD.cheesecake].map(
                (src, i) => (
                  <Pic key={src} src={src} alt="" className={`aspect-square w-full rounded-lg object-cover ${i === 0 ? "ring-2 ring-lime-500 ring-offset-1" : ""}`} />
                ),
              )}
            </div>
          </Tile>

          {/* Two slim tiles along the bottom */}
          <Tile className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <TileHead icon={Mail} title="Emails from your address" text="Connect Gmail; customers hear from you." />
            <div className="min-w-0 flex-1 rounded-2xl bg-[#F6F6F7] p-3 ring-1 ring-zinc-200">
              <p className="truncate text-[10px] text-zinc-400">From: orders@emberkitchen.com</p>
              <p className="mt-0.5 truncate text-xs font-semibold text-zinc-900">Your order #1047 is being prepared</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-lime-700">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-500" /> Gmail connected
              </p>
            </div>
          </Tile>

          <Tile className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <TileHead icon={Store} title="Many stores, one login" text="Each brand keeps its own menu and orders." />
            <div className="min-w-0 flex-1 space-y-1">
              {[
                ["Plato Kitchen", "38 today", true],
                ["Saffron House", "21 today", false],
              ].map(([name, orders, on]) => (
                <div
                  key={name as string}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 ${on ? "bg-zinc-900 text-white" : "bg-[#F6F6F7] text-zinc-700 ring-1 ring-zinc-200"}`}
                >
                  <span className={`flex h-5 w-5 items-center justify-center rounded-md text-[9px] font-bold ${on ? "bg-lime-400 text-zinc-900" : "bg-white text-zinc-500"}`}>
                    {(name as string).charAt(0)}
                  </span>
                  <span className="flex-1 truncate text-[11px] font-semibold">{name}</span>
                  <span className={`text-[10px] ${on ? "text-zinc-400" : "text-zinc-500"}`}>{orders}</span>
                  {on && <ChevronDown className="h-3 w-3 text-zinc-400" />}
                </div>
              ))}
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}

function Tile({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <article className={`rounded-3xl bg-[#F6F6F7]/60 p-5 ring-1 ring-zinc-200 ${className}`}>{children}</article>;
}

function TileHead({ icon: Icon, title, text, dark = false }: { icon: LucideIcon; title: string; text: string; dark?: boolean }) {
  return (
    <div className="relative min-w-0 sm:max-w-[15rem]">
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-xl ${dark ? "bg-lime-400 text-zinc-900" : "bg-white text-zinc-700 ring-1 ring-zinc-200"}`}
      >
        <Icon className="h-4 w-4" strokeWidth={1.9} />
      </span>
      <h3 className={`mt-3 text-[15px] font-semibold tracking-tight ${dark ? "text-white" : "text-zinc-900"}`}>{title}</h3>
      <p className={`mt-0.5 text-[13px] leading-snug ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{text}</p>
    </div>
  );
}

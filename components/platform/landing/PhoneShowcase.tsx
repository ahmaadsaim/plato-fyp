"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  BatteryFull,
  Bike,
  Check,
  ChefHat,
  CreditCard,
  MessageCircle,
  Minus,
  Phone as PhoneIcon,
  Plus,
  ShoppingBag,
  Signal,
  Star,
  Wifi,
} from "lucide-react";
import { LOOK_ORDER, LOOKS, onPreviewDesign, outlined, PREVIEW_ANCHOR, type DesignId, type Look } from "./storeLooks";
import { Pic } from "./Pic";
import { FOOD } from "./foodPhotos";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";

const STEPS = [
  { title: "They browse your menu", text: "Your photos, prices and deals, on your own web address. Nothing to download." },
  { title: "They check out in seconds", text: "Cash on delivery, card, or send the order to you over WhatsApp." },
  { title: "They follow every step", text: "A live tracking link shows the order from accepted to at the door." },
];

/** One store, one menu: only the design changes between the tabs. */
const DISHES = [
  { img: FOOD.crispyChickenBurger, name: "Hot Crunch", price: "Rs 950", note: "Fried chicken, slaw, chilli mayo", badge: "Hot" },
  { img: FOOD.baconBurger, name: "Double Stack", price: "Rs 1,150", note: "Two smashed patties, cheese" },
  { img: FOOD.loadedFries, name: "Loaded Fries", price: "Rs 650", note: "Cheese sauce, jalapeños" },
];
const CATEGORIES = [
  { img: FOOD.classicBurger, name: "Burgers" },
  { img: FOOD.chickenWings, name: "Wings" },
  { img: FOOD.fries, name: "Sides" },
  { img: FOOD.brownies, name: "Desserts" },
];
// The same dishes as on the menu, so they keep the same photos.
const CART = [
  { img: FOOD.baconBurger, name: "Double Stack", price: "Rs 1,150" },
  { img: FOOD.loadedFries, name: "Loaded Fries", price: "Rs 650" },
];
const SUBTOTAL = 1800;
const DELIVERY = 150;
const rs = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** Whether the status bar sits on something dark, per design: menu, checkout, tracking. */
const LIGHT_STATUS: Record<DesignId, [boolean, boolean, boolean]> = {
  crunch: [true, false, true],
  bloom: [false, false, false],
  maison: [false, false, true],
  street: [true, false, false],
};

export function PhoneShowcase() {
  const [design, setDesign] = useState<DesignId>("crunch");
  useEffect(() => onPreviewDesign(setDesign), []);
  const look = LOOKS[design];
  const screens = [MenuScreen, CheckoutScreen, TrackingScreen];

  return (
    <>
      {/* Design switcher */}
      <div id={PREVIEW_ANCHOR} className="mx-auto mt-10 flex max-w-6xl scroll-mt-24 flex-col items-center gap-3 px-5">
        <div role="tablist" aria-label="Store design" className="grid grid-cols-2 gap-1 rounded-3xl border border-zinc-200 bg-white p-1 sm:flex sm:rounded-full">
          {LOOK_ORDER.map((id) => {
            const l = LOOKS[id];
            const on = id === design;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setDesign(id)}
                className={`relative flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-300 cursor-pointer ${
                  on ? "text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {/* The dark pill slides from the old choice to the new one. */}
                {on && (
                  <motion.span
                    layoutId="design-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-zinc-900"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
                <span className="flex overflow-hidden rounded-full ring-1 ring-black/10">
                  {[l.c.primary, l.c.ink, l.c.surface].map((color) => (
                    <span key={color} className="h-3.5 w-1.5" style={{ backgroundColor: color }} />
                  ))}
                </span>
                {l.name}
              </button>
            );
          })}
        </div>
        <p key={design} className="phone-screen-in text-center text-xs text-zinc-500">
          Same menu, {LOOK_ORDER.length} designs. {look.description.split(":")[0]}.{" "}
          <a href={`/demo/${look.themeId}`} className="inline-flex items-center gap-0.5 font-semibold text-zinc-800 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-800">
            Open the full demo
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </p>
      </div>

      <div className="relative mt-12">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[460px] w-full max-w-[900px] -translate-x-1/2 -translate-y-1/2 opacity-[0.16] transition-colors duration-700 [mask-image:radial-gradient(closest-side,#000,transparent)]"
          style={{ backgroundColor: look.c.primary }}
        />
        <ol className="flex snap-x snap-mandatory gap-8 overflow-x-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-auto lg:max-w-6xl lg:grid lg:grid-cols-3 lg:overflow-visible lg:gap-10">
          {screens.map((Screen, i) => (
            <li key={STEPS[i].title} className={`flex shrink-0 snap-center flex-col items-center ${i === 1 ? "lg:-translate-y-8" : "lg:translate-y-4"}`}>
              <PhoneFrame lightStatus={LIGHT_STATUS[design][i]} look={look} index={i}>
                <Screen look={look} />
              </PhoneFrame>
              <div className="mt-8 max-w-[270px] text-center">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-lime-400">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-zinc-900">{STEPS[i].title}</h3>
                <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">{STEPS[i].text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

/** A modern phone: thin dark bezel, side buttons, a status bar laid over the screen, the island, and the home bar. */
/** The screen is redrawn per design, so it settles in afresh each time; the phones follow one another. */
function PhoneFrame({ children, lightStatus, look, index }: { children: React.ReactNode; lightStatus: boolean; look: Look; index: number }) {
  return (
    <div aria-hidden="true" className="relative select-none">
      <span className="absolute -left-[3px] top-24 h-8 w-[3px] rounded-l bg-zinc-700" />
      <span className="absolute -left-[3px] top-36 h-12 w-[3px] rounded-l bg-zinc-700" />
      <span className="absolute -right-[3px] top-32 h-16 w-[3px] rounded-r bg-zinc-700" />
      <div className="rounded-[2.9rem] bg-zinc-900 p-[7px] shadow-[0_50px_100px_-35px_rgba(24,24,27,0.6)] ring-1 ring-zinc-700">
        <div className="relative h-[580px] w-[272px] overflow-hidden rounded-[2.4rem] transition-colors duration-500" style={{ background: look.c.bg, color: look.c.ink, ...look.body }}>
          <div key={look.id} className="phone-screen-in absolute inset-0 flex flex-col" style={{ animationDelay: `${index * 80}ms` }}>
            {children}
          </div>
          <div className={`absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 pt-1 font-sans text-[11px] font-semibold transition-colors duration-500 ${lightStatus ? "text-white" : "text-zinc-900"}`}>
            <span>9:41</span>
            <span className="flex items-center gap-1">
              <Signal className="h-3 w-3" strokeWidth={2.5} />
              <Wifi className="h-3 w-3" strokeWidth={2.5} />
              <BatteryFull className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
          </div>
          <span className="absolute left-1/2 top-2.5 z-30 h-[26px] w-[86px] -translate-x-1/2 rounded-full bg-black" />
          <span className="absolute bottom-1.5 left-1/2 z-30 h-1 w-24 -translate-x-1/2 rounded-full bg-zinc-900/80" />
        </div>
      </div>
    </div>
  );
}

/** A button pinned to the bottom of the screen. */
function BottomButton({ style, children }: { style: React.CSSProperties; children: React.ReactNode }) {
  return (
    <div className="absolute inset-x-3 bottom-5 z-10">
      <span className="flex items-center justify-between px-4 py-2.5 text-[12px] shadow-xl" style={style}>
        {children}
      </span>
    </div>
  );
}

/* ───────────────────────────── Menu, one per design ───────────────────────────── */

function MenuScreen({ look }: { look: Look }) {
  if (look.id === "bloom") return <BloomMenu look={look} />;
  if (look.id === "maison") return <MaisonMenu look={look} />;
  if (look.id === "street") return <StreetMenu look={look} />;
  return <CrunchMenu look={look} />;
}

const crunchStripes = (color: string, size = 14) => `repeating-linear-gradient(90deg, ${color} 0 ${size}px, transparent ${size}px ${size * 2}px)`;

function CrunchMenu({ look }: { look: Look }) {
  const { c, head } = look;
  return (
    <>
      <div className="shrink-0 pt-11 text-center" style={{ background: c.ink }}>
        <p className="pb-1.5 text-[8.5px] font-semibold text-white/90">Hot, crisp and ready in 20 minutes</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 bg-white px-3.5 py-2.5">
        <span className="flex h-8 items-center justify-center rounded-full px-2 text-white" style={{ background: c.primary }}><PlatoWordmark className="h-3 w-auto" /></span>
        <span className="text-[17px] leading-none" style={head}>Plato Kitchen</span>
        <span className="relative ml-auto flex h-8 w-8 items-center justify-center rounded-full border-2" style={{ borderColor: c.ink }}>
          <ShoppingBag className="h-3.5 w-3.5" />
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ background: c.primary }}>2</span>
        </span>
      </div>
      <div className="h-1.5 shrink-0" style={{ background: crunchStripes(c.primary) }} />

      <div className="relative shrink-0 overflow-hidden px-3.5 pb-4 pt-3.5 text-white" style={{ background: c.primary }}>
        <span className="inline-block px-1.5 py-0.5 text-[8px]" style={{ ...head, background: "#fff", color: c.primary }}>New: the double crunch box</span>
        <p className="mt-2 text-[34px] leading-[0.9]" style={head}>Crispy.<br />Loud.<br />Hot.</p>
        <span className="mt-3 inline-block rounded-full bg-white px-4 py-1.5 text-[11px]" style={{ ...head, color: c.primary }}>Order now</span>
        <p className="mt-2 text-[8.5px] font-semibold text-white/90">★ 4.8 (1.2k+ reviews) · 25 min delivery</p>
        <div className="absolute -right-5 top-4 h-[128px] w-[128px] overflow-hidden rounded-full border-[6px] border-white">
          <Pic size={300} src={look.heroImage} alt="" className="h-full w-full object-cover" />
        </div>
        <span className="absolute right-[78px] top-[112px] flex h-12 w-12 -rotate-12 items-center justify-center rounded-full text-center text-[9px] leading-none text-white shadow-lg" style={{ ...head, background: c.ink }}>
          Fresh<br />fried
        </span>
      </div>
      <div className="-mt-2 h-2 shrink-0 opacity-90" style={{ background: crunchStripes("#ffffff") }} />

      <div className="shrink-0 px-3.5 py-3" style={{ background: c.surface }}>
        <p className="text-[13px] leading-none" style={head}>What are you craving?</p>
        <div className="mt-2.5 flex gap-2.5">
          {CATEGORIES.map(({ img, name }) => (
            <span key={name} className="w-[52px] text-center">
              <span className="block h-[52px] w-[52px] overflow-hidden rounded-full border-[3px]" style={{ borderColor: c.primary }}>
                <Pic src={img} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="mt-1 block text-[9px] leading-none" style={head}>{name}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 px-3.5 pt-3">
        <span className="shrink-0 text-[15px] leading-none" style={head}>Burgers</span>
        <span className="h-2 flex-1" style={{ background: crunchStripes(c.primary) }} />
      </div>
      <div className="grid grid-cols-2 gap-2 px-3.5 pt-2">
        {DISHES.slice(0, 2).map((d) => (
          <div key={d.name} className="overflow-hidden rounded-2xl border-2" style={{ borderColor: c.border }}>
            <span className="relative block">
              <Pic size={128} src={d.img} alt="" className="h-16 w-full object-cover" />
              {d.badge && <span className="absolute left-0 top-1.5 px-1.5 py-0.5 text-[8px] text-white" style={{ ...head, background: c.primary }}>{d.badge}</span>}
            </span>
            <span className="block px-2 pt-1.5 text-[11px] leading-none" style={head}>{d.name}</span>
            <span className="block px-2 pt-1 text-[12px] leading-none" style={head}>{d.price}</span>
          </div>
        ))}
      </div>

      <BottomButton style={{ ...look.button, padding: "0.5rem 1rem 0.5rem 0.5rem" }}>
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[11px]" style={{ color: c.primary }}>2</span>
          <span className="text-[13px]">View order</span>
        </span>
        <span className="text-[13px]">{rs(SUBTOTAL)}</span>
      </BottomButton>
    </>
  );
}

function BloomMenu({ look }: { look: Look }) {
  const { c, head } = look;
  return (
    <>
      <div className="shrink-0 pt-11 text-center" style={{ background: c.accent }}>
        <p className="pb-1.5 text-[8.5px] font-medium" style={{ color: "#2b1a10" }}>Fresh bakes from 7am</p>
      </div>
      <div className="relative shrink-0 px-3 pt-2.5">
        <div className="flex items-center gap-2 rounded-full border bg-white py-1.5 pl-1.5 pr-1.5 shadow-md" style={{ borderColor: c.border }}>
          <span className="flex h-7 items-center justify-center rounded-full px-1.5" style={{ background: c.surface, color: c.primary }}><PlatoWordmark className="h-2.5 w-auto" /></span>
          <span className="text-[14px] leading-none" style={head}>Plato Kitchen</span>
          <span className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-full" style={{ background: c.surface }}>
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-bold text-white" style={{ background: c.primary }}>2</span>
          </span>
        </div>
      </div>

      <div className="relative shrink-0 overflow-hidden px-4 pb-4 pt-4">
        <span className="absolute -left-16 -top-10 h-36 w-36 rounded-full opacity-50 blur-2xl" style={{ background: c.accent }} />
        <div className="relative w-[136px]">
          <p className="text-[8.5px] font-semibold" style={{ color: c.primary }}>✿ Baked and brewed in house</p>
          <p className="mt-1.5 text-[22px] leading-[1.08]" style={head}>Slow mornings, warm bites.</p>
          <span className="mt-3 inline-block px-3.5 py-1.5 text-[10px]" style={look.button}>Order for pickup</span>
          <div className="mt-3 flex gap-4 text-[8px]" style={{ color: c.muted }}>
            <p><span className="block text-[14px] leading-tight" style={{ ...head, color: c.ink }}>4.8★</span>1.2k+ reviews</p>
            <p><span className="block text-[14px] leading-tight" style={{ ...head, color: c.ink }}>25 min</span>to your door</p>
          </div>
        </div>
        <div className="absolute right-4 top-4 h-[136px] w-[100px]">
          <span className="absolute inset-0 translate-x-2 translate-y-2 rounded-t-full rounded-b-2xl" style={{ background: c.surface }} />
          <span className="absolute inset-0 overflow-hidden rounded-t-full rounded-b-2xl shadow-lg">
            <Pic size={300} src={look.heroImage} alt="" className="h-full w-full object-cover" />
          </span>
        </div>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-1.5 px-3.5">
        {CATEGORIES.map(({ img, name }) => (
          <span key={name} className="flex items-center gap-1.5 rounded-full border bg-white p-1 pr-2" style={{ borderColor: c.border }}>
            <Pic src={img} alt="" className="h-6 w-6 rounded-full object-cover" />
            <span className="text-[10px] font-semibold">{name}</span>
          </span>
        ))}
      </div>

      <div className="px-3.5 pt-3">
        <p className="text-[16px] leading-none" style={head}>From the counter</p>
        <div className="relative mt-2 h-[104px] overflow-hidden rounded-[1.4rem]">
          <Pic size={300} src={DISHES[1].img} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3 text-white">
            <div>
              <span className="rounded-full px-2 py-0.5 text-[8px] font-semibold" style={{ background: c.accent, color: "#2b1a10" }}>House favourite</span>
              <p className="mt-1 text-[15px] leading-none" style={head}>{DISHES[1].name}</p>
              <p className="mt-0.5 text-[10px]" style={head}>{DISHES[1].price}</p>
            </div>
            <span className="flex h-7 w-7 items-center justify-center rounded-full text-white shadow-md" style={{ background: c.primary }}>
              <Plus className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>

      <BottomButton style={look.button}>
        <span>View order · 2 items</span>
        <span>{rs(SUBTOTAL)}</span>
      </BottomButton>
    </>
  );
}

function MaisonMenu({ look }: { look: Look }) {
  const { c, head } = look;
  const caps = "uppercase tracking-[0.28em]";
  return (
    <>
      <div className="shrink-0 border-b pt-11 text-center" style={{ borderColor: c.border }}>
        <p className={`pb-1.5 text-[6.5px] ${caps}`} style={{ color: c.primary }}>Reservations and takeaway, nightly from six</p>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-2 border-b py-2.5 relative" style={{ borderColor: c.border }}>
        <span className="flex h-6 items-center justify-center rounded-full border px-1.5" style={{ borderColor: c.primary, color: c.primary }}><PlatoWordmark className="h-2.5 w-auto" /></span>
        <span className="text-[19px] leading-none tracking-wide" style={head}>Plato Kitchen</span>
        <ShoppingBag className="absolute right-4 h-3.5 w-3.5" />
      </div>

      <div className="relative flex h-[176px] shrink-0 items-center justify-center px-5 text-center text-white">
        <Pic size={300} src={look.heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-black/60" />
        <div className="relative">
          <p className={`text-[6.5px] ${caps}`}>Seasonal tasting kitchen</p>
          <p className="mt-2 text-[27px] leading-[1.02]" style={head}>An evening, plated.</p>
          <p className="mt-1.5 text-[10px] italic opacity-85" style={head}>Cooked to order, served with care</p>
          <span className={`mt-3 inline-block border border-white px-4 py-1.5 text-[7px] ${caps}`}>View the menu</span>
        </div>
      </div>

      <div className="shrink-0 px-5 pt-4 text-center">
        <p className={`text-[6.5px] ${caps}`} style={{ color: c.primary }}>The courses</p>
        <p className="mt-1 text-[22px] leading-none" style={head}>À la carte</p>
        <div className="mx-auto mt-2 flex w-24 items-center gap-2" style={{ color: c.primary }}>
          <span className="h-px flex-1 bg-current" />
          <span className="text-[6px]">◆</span>
          <span className="h-px flex-1 bg-current" />
        </div>
        <p className="mt-2 flex justify-center gap-3 text-[12px] italic" style={head}>
          {CATEGORIES.map(({ name }, i) => (
            <span key={name} className={i === 0 ? "border-b" : undefined} style={{ borderColor: c.ink }}>{name}</span>
          ))}
        </p>
      </div>

      <div className="px-5 pt-1">
        {DISHES.map((d) => (
          <div key={d.name} className="border-b py-2" style={{ borderColor: c.border }}>
            <p className="flex items-baseline gap-2">
              <span className="text-[14px] leading-tight" style={head}>{d.name}</span>
              <span className="flex-1 border-b border-dotted" style={{ borderColor: c.primary }} />
              <span className="text-[13px]" style={head}>{d.price}</span>
            </p>
            <p className="mt-0.5 flex justify-between gap-2 text-[8.5px] italic" style={{ color: c.muted }}>
              {d.note}
              <span className={`not-italic text-[6.5px] ${caps}`} style={{ color: c.primary }}>+ Add</span>
            </p>
          </div>
        ))}
      </div>

      <BottomButton style={{ ...look.button, fontSize: 8 }}>
        <span>View order · 2</span>
        <span>{rs(SUBTOTAL)}</span>
      </BottomButton>
    </>
  );
}

function StreetMenu({ look }: { look: Look }) {
  const { c, head } = look;
  const tiles = [c.primary, c.accent, c.surface, c.card];
  return (
    <>
      <div className="shrink-0 overflow-hidden whitespace-nowrap pt-11" style={{ background: c.ink, color: c.bg }}>
        <p className="pb-1.5 text-[8px]" style={head}>Open late ★ Cash or card ★ Hot off the grill ★ Open late</p>
      </div>
      <div className="shrink-0 px-3 pt-2.5">
        <div className="flex items-center gap-2 rounded-xl px-2 py-1.5" style={outlined(c.card)}>
          <span className="flex h-7 items-center justify-center rounded-md border-2 px-1.5" style={{ borderColor: c.ink, background: c.surface }}><PlatoWordmark className="h-2.5 w-auto" /></span>
          <span className="text-[13px] leading-none" style={head}>Plato Kitchen</span>
          <span className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-md border-2" style={{ borderColor: c.ink, background: c.surface }}>
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 text-[7px] font-bold" style={{ borderColor: c.ink, background: c.primary }}>2</span>
          </span>
        </div>
      </div>

      <div className="relative mt-3 shrink-0 px-3.5 py-3.5" style={{ background: c.surface, borderBlock: `2.5px solid ${c.ink}` }}>
        <div className="relative z-10 w-[140px]">
          <span className="inline-block -rotate-2 rounded px-1.5 py-0.5 text-[8px]" style={{ ...head, ...outlined(c.card, 2) }}>Straight off the cart</span>
          <p className="mt-2.5 text-[25px] leading-[0.98]" style={head}>Loaded. Saucy. Loud.</p>
          <span className="mt-3 inline-block px-3 py-1.5 text-[10px]" style={look.button}>I&apos;m hungry</span>
        </div>
        <div className="absolute right-4 top-4 h-[118px] w-[94px] rotate-3 overflow-hidden rounded-2xl" style={outlined(c.card, 5)}>
          <Pic size={300} src={look.heroImage} alt="" className="h-full w-full object-cover" />
        </div>
        <span className="absolute right-[92px] top-[94px] z-10 flex h-12 w-12 -rotate-12 items-center justify-center rounded-full text-center text-[8px] leading-tight" style={{ ...head, ...outlined(c.accent, 2) }}>
          Extra saucy
        </span>
      </div>

      <div className="shrink-0 px-3.5 pt-3">
        <p className="text-[15px] leading-none" style={head}>Pick your poison</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {CATEGORIES.map(({ img, name }, i) => (
            <span key={name} className="rounded-lg p-1" style={{ ...outlined(tiles[i], 2), borderWidth: 2 }}>
              <Pic src={img} alt="" className="aspect-square w-full rounded-md border-2 object-cover" style={{ borderColor: c.ink }} />
              <span className="mt-1 block text-[7px] leading-none" style={head}>{name}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="px-3.5 pt-3">
        <div className="flex items-center gap-2.5 rounded-xl p-2" style={outlined(c.card)}>
          <Pic src={DISHES[0].img} alt="" className="h-12 w-12 rounded-lg border-2 object-cover" style={{ borderColor: c.ink }} />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] leading-none" style={head}>{DISHES[0].name}</span>
            <span className="mt-1 block text-[8.5px]" style={{ color: c.muted }}>{DISHES[0].note}</span>
            <span className="mt-1 inline-block rounded px-1 text-[10px]" style={{ ...head, background: c.primary }}>{DISHES[0].price}</span>
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={outlined(c.accent, 2)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        </div>
      </div>

      <BottomButton style={look.button}>
        <span>View order · 2</span>
        <span>{rs(SUBTOTAL)}</span>
      </BottomButton>
    </>
  );
}

/* ───────────────────────────── Checkout and tracking, in each design's look ───────────────────────────── */

/** The thin line under a screen's title, as each design draws its dividers. */
function Divider({ look }: { look: Look }) {
  const { c } = look;
  if (look.id === "crunch") return <div className="h-1.5 shrink-0" style={{ background: crunchStripes(c.primary) }} />;
  if (look.id === "street") return <div className="h-[2.5px] shrink-0" style={{ background: c.ink }} />;
  if (look.id === "maison") {
    return (
      <div className="mx-auto flex w-24 shrink-0 items-center gap-2 pb-1" style={{ color: c.primary }}>
        <span className="h-px flex-1 bg-current" />
        <span className="text-[6px]">◆</span>
        <span className="h-px flex-1 bg-current" />
      </div>
    );
  }
  return null;
}

function ScreenTitle({ look, title }: { look: Look; title: string }) {
  const { c } = look;
  const round = look.id === "maison" ? 0 : look.id === "street" ? 8 : 9999;
  const center = look.id === "maison";
  return (
    <div className="shrink-0 pt-11" style={{ background: look.id === "crunch" ? "#fff" : c.bg }}>
      <div className={`relative flex items-center gap-2.5 px-3.5 pb-2.5 ${center ? "justify-center" : ""}`}>
        <span
          className={`flex h-8 w-8 items-center justify-center ${center ? "absolute left-3.5" : ""}`}
          style={look.id === "street" ? { ...outlined(c.card, 2), borderRadius: round } : { border: `${look.id === "maison" ? 1 : 2}px solid ${look.id === "maison" ? c.border : c.ink}`, borderRadius: round }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </span>
        <span className={look.id === "maison" || look.id === "bloom" ? "text-[22px] leading-none" : "text-[19px] leading-none"} style={look.head}>
          {title}
        </span>
      </div>
      <Divider look={look} />
    </div>
  );
}

function CheckoutScreen({ look }: { look: Look }) {
  const { c, head } = look;
  const total = SUBTOTAL + DELIVERY - look.promo.off;
  const payments = [
    { icon: Banknote, label: "Cash on delivery", on: true },
    { icon: CreditCard, label: "Card", on: false },
    { icon: MessageCircle, label: "Order on WhatsApp", on: false },
  ];
  const street = look.id === "street";
  const maison = look.id === "maison";
  const optionRadius = maison ? 0 : street ? 10 : 9999;

  return (
    <>
      <ScreenTitle look={look} title="Your order" />

      <div className="space-y-2.5 px-3.5 pt-3">
        {CART.map((item) => (
          <div key={item.name} className="flex items-center gap-2.5 p-1.5" style={look.card}>
            <Pic src={item.img} alt="" className="h-11 w-11 object-cover" style={{ borderRadius: look.photoRadius, border: street ? `2px solid ${c.ink}` : undefined }} />
            <span className="min-w-0 flex-1">
              <span className={`block leading-none ${maison ? "text-[15px]" : "text-[12px]"}`} style={head}>{item.name}</span>
              <span className="mt-1 block text-[11px] font-semibold leading-none" style={{ color: c.price }}>{item.price}</span>
            </span>
            <span className="flex items-center gap-1.5 text-[12px] font-semibold">
              <span className="flex h-5 w-5 items-center justify-center" style={{ border: `${maison ? 1 : 2}px solid ${maison ? c.border : c.ink}`, borderRadius: maison ? 0 : street ? 6 : 9999 }}>
                <Minus className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              1
              <span
                className="flex h-5 w-5 items-center justify-center"
                style={{ background: c.primary, color: c.onPrimary, borderRadius: maison ? 0 : street ? 6 : 9999, border: street ? `2px solid ${c.ink}` : undefined }}
              >
                <Plus className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
            </span>
          </div>
        ))}

        <div
          className="flex items-center justify-between border-2 border-dashed px-3 py-1.5"
          style={{ borderColor: street ? c.ink : c.primary, borderRadius: maison ? 0 : look.id === "crunch" ? 0 : 9999, background: street ? c.surface : look.id === "bloom" ? c.card : undefined }}
        >
          <span className={`text-[13px] ${look.id === "bloom" ? "font-mono font-bold" : ""} tracking-[0.18em]`} style={look.id === "bloom" ? undefined : head}>{look.promo.code}</span>
          <span className="text-[9px] font-bold" style={{ color: street ? c.ink : c.primary }}>Applied · −{rs(look.promo.off)}</span>
        </div>

        <div>
          <p className={maison ? "text-[6.5px] uppercase tracking-[0.28em]" : "text-[12px] leading-none"} style={maison ? { color: c.primary } : head}>How are you paying?</p>
          <div className="mt-1.5 space-y-1.5">
            {payments.map(({ icon: Icon, label, on }) => (
              <span
                key={label}
                className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-semibold"
                style={
                  street
                    ? { ...outlined(on ? c.surface : c.card, on ? 2 : 0), borderWidth: 2, borderRadius: optionRadius, color: c.ink }
                    : { border: `${maison ? 1 : 2}px solid ${on ? (maison ? c.ink : c.primary) : c.border}`, borderRadius: optionRadius, color: on ? c.ink : c.muted, background: c.card }
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                <span
                  className="ml-auto flex h-3.5 w-3.5 items-center justify-center rounded-full border-2"
                  style={{ borderColor: on ? (street ? c.ink : c.primary) : c.border, background: on ? (street ? c.ink : c.primary) : "transparent" }}
                >
                  {on && <Check className="h-2 w-2 text-white" strokeWidth={4} />}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="px-3 py-2 text-[10px]" style={{ background: c.surface, color: street ? c.ink : c.muted, borderRadius: maison ? 0 : street ? 12 : 16, border: street ? `2px solid ${c.ink}` : undefined }}>
          <p className="flex justify-between">Subtotal <span>{rs(SUBTOTAL)}</span></p>
          <p className="flex justify-between">Delivery <span>{rs(DELIVERY)}</span></p>
          <p className="flex justify-between">{look.promo.code} <span style={{ color: street ? c.ink : c.primary }}>−{rs(look.promo.off)}</span></p>
          <p className="mt-1 flex items-baseline justify-between text-[16px] leading-none" style={{ ...head, color: c.ink }}>
            Total <span style={{ color: c.price }}>{rs(total)}</span>
          </p>
        </div>
      </div>

      <BottomButton style={{ ...look.button, justifyContent: "center", fontSize: maison ? 8 : 13 }}>
        <span className="w-full text-center">Place order · {rs(total)}</span>
      </BottomButton>
    </>
  );
}

/** How each design opens the tracking page: its own hero block. */
const TRACK_TOP: Record<DesignId, { bg: string; fg: string; title: string; size: number; sticker: React.CSSProperties }> = {
  crunch: { bg: LOOKS.crunch.c.primary, fg: "#fff", title: "On the\nway!", size: 40, sticker: { background: LOOKS.crunch.c.ink, color: "#fff", transform: "rotate(12deg)" } },
  bloom: { bg: LOOKS.bloom.c.surface, fg: LOOKS.bloom.c.ink, title: "On its way\nto you", size: 28, sticker: { background: "#fff", color: LOOKS.bloom.c.primary, boxShadow: "0 10px 20px -10px rgba(0,0,0,0.3)" } },
  maison: { bg: LOOKS.maison.c.ink, fg: LOOKS.maison.c.bg, title: "Your table,\nat your door", size: 28, sticker: { border: `1px solid ${LOOKS.maison.c.primary}`, color: LOOKS.maison.c.bg } },
  street: { bg: LOOKS.street.c.primary, fg: LOOKS.street.c.ink, title: "On the\nway!", size: 32, sticker: { ...outlined(LOOKS.street.c.accent, 3), color: LOOKS.street.c.ink, transform: "rotate(-10deg)" } },
};

function TrackingScreen({ look }: { look: Look }) {
  const { c, head } = look;
  const top = TRACK_TOP[look.id];
  const street = look.id === "street";
  const maison = look.id === "maison";
  const steps = [
    { label: "Placed", icon: Check, state: "done" },
    { label: "Cooking", icon: ChefHat, state: "done" },
    { label: "On the way", icon: Bike, state: "current" },
    { label: "Here", icon: ShoppingBag, state: "next" },
  ];
  const stepRadius = maison ? 0 : street ? 8 : 9999;

  return (
    <>
      <div
        className={`relative shrink-0 overflow-hidden px-4 pb-5 pt-12 ${maison ? "text-center" : ""}`}
        style={{ background: top.bg, color: top.fg, borderBottom: street ? `2.5px solid ${c.ink}` : undefined }}
      >
        <span
          className={`inline-block px-1.5 py-0.5 text-[8px] ${maison ? "uppercase tracking-[0.28em]" : ""}`}
          style={
            street
              ? { ...head, ...outlined(c.card, 2), borderRadius: 4 }
              : maison
                ? { color: c.primary }
                : { ...(look.id === "crunch" ? head : { fontWeight: 600 }), background: look.id === "crunch" ? "#fff" : c.card, color: c.primary, borderRadius: look.id === "bloom" ? 9999 : 0 }
          }
        >
          Order #1047
        </span>
        <p className="mt-2 whitespace-pre-line leading-[0.92]" style={{ ...head, fontSize: top.size }}>{top.title}</p>
        <p className={`mt-2 text-[10px] font-semibold ${maison ? "italic font-normal" : ""}`} style={{ opacity: 0.9 }}>Arriving 8:24 pm · about 12 minutes</p>
        {!maison && (
          <span className="absolute -right-3 top-12 flex h-20 w-20 items-center justify-center rounded-full text-center text-[13px] leading-none" style={{ ...head, ...top.sticker }}>
            12<br />min
          </span>
        )}
      </div>
      {look.id === "crunch" && <div className="-mt-2 h-2 shrink-0 opacity-90" style={{ background: crunchStripes("#ffffff") }} />}

      <div className="flex shrink-0 items-start justify-between px-4 py-3" style={{ background: street ? c.surface : c.surface, borderBottom: street ? `2.5px solid ${c.ink}` : undefined }}>
        {steps.map(({ label, icon: Icon, state }, i) => (
          <React.Fragment key={label}>
            <span className="flex w-12 flex-col items-center text-center">
              <span
                className="flex h-8 w-8 items-center justify-center border-2"
                style={{
                  borderRadius: stepRadius,
                  background: state === "done" ? c.ink : state === "current" ? c.primary : c.card,
                  borderColor: street ? c.ink : state === "next" ? c.border : state === "current" ? c.primary : c.ink,
                  color: state === "next" ? c.muted : state === "current" ? c.onPrimary : street ? c.surface : "#fff",
                  boxShadow: state === "current" ? (street ? `2px 2px 0 ${c.ink}` : `0 0 0 4px ${c.primary}33`) : undefined,
                }}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
              <span className={`mt-1.5 text-[8.5px] leading-none ${maison ? "italic" : ""}`} style={{ ...head, color: state === "next" ? c.muted : c.ink }}>{label}</span>
            </span>
            {i < steps.length - 1 && <span className="mt-4 h-0.5 flex-1" style={{ background: i < 2 ? c.ink : c.border }} />}
          </React.Fragment>
        ))}
      </div>

      <div className="space-y-2.5 px-3.5 pt-3">
        <div className="relative h-[104px] overflow-hidden" style={{ ...look.card, background: maison ? c.surface : look.id === "bloom" ? "#E9EDE3" : "#EFEBE4" }}>
          <svg viewBox="0 0 240 104" className="absolute inset-0 h-full w-full" fill="none" preserveAspectRatio="xMidYMid slice">
            <path d="M0 34 H240 M0 78 H240 M52 0 V104 M140 0 V104 M200 0 V104" stroke="#fff" strokeWidth="8" />
            <rect x="62" y="42" width="68" height="28" rx="5" fill={street ? c.surface : "#E3DACB"} opacity={street ? 0.6 : 1} />
            <path d="M52 96 V78 H140 V34 H200" stroke={c.primary} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 7" />
            <path d="M52 96 V78 H122" stroke={street ? c.ink : c.primary} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="absolute left-[104px] top-[62px] flex h-7 w-7 items-center justify-center rounded-full shadow-lg ring-[3px] ring-white" style={{ background: c.primary, color: c.onPrimary }}>
            <Bike className="h-3.5 w-3.5" />
          </span>
          <span className="absolute left-[188px] top-[22px] flex h-6 w-6 items-center justify-center rounded-full shadow-md ring-[3px] ring-white" style={{ background: c.ink }}>
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </span>
        </div>

        <div className="flex items-center gap-2.5 p-2" style={look.card}>
          <span className="flex h-9 w-9 items-center justify-center text-[12px]" style={{ ...head, background: c.accent, color: maison ? c.bg : c.ink, borderRadius: maison ? 0 : 9999, border: street ? `2px solid ${c.ink}` : undefined }}>
            AR
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] leading-none" style={head}>Ali · your rider</span>
            <span className="mt-1 flex items-center gap-0.5 text-[9px]" style={{ color: c.muted }}>
              <Star className="h-2.5 w-2.5" style={{ fill: "#FFB81C", color: "#FFB81C" }} /> 4.9 · Honda CD 70
            </span>
          </span>
          <span className="flex h-8 w-8 items-center justify-center" style={{ background: c.primary, color: c.onPrimary, borderRadius: maison ? 0 : street ? 8 : 9999, border: street ? `2px solid ${c.ink}` : undefined }}>
            <PhoneIcon className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>

      <BottomButton style={{ ...look.button2, justifyContent: "center", fontSize: maison ? 8 : 13 }}>
        <span className="w-full text-center">Share tracking link</span>
      </BottomButton>
    </>
  );
}

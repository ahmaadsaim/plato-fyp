"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowRight, ChartNoAxesColumn, Check, House, Package, Palette, Sparkles } from "lucide-react";
import { HomeMockup, ProductsMockup, SalesMockup, ThemeMockup } from "./DashboardMockups";
import { usePageSettled } from "@/lib/usePageSettled";

/** Fades a line up into place, once the freshly loaded page has settled so the motion is smooth. */
const riseWhen = (settled: boolean) => (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: settled ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
  transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/** An even number, so the high/low rhythm carries on unbroken where the loop joins. */
const SCREENS = [
  { key: "sales", label: "Live orders & sales", icon: ChartNoAxesColumn, Mockup: SalesMockup },
  { key: "home", label: "Your store’s home base", icon: House, Mockup: HomeMockup },
  { key: "products", label: "Menu & products", icon: Package, Mockup: ProductsMockup },
  { key: "theme", label: "Theme & design", icon: Palette, Mockup: ThemeMockup },
];

/** Pixels per second the row glides at. */
const DRIFT_SPEED = 28;
/** How far the screens at the edges sink below the middle one, in px, and how far they turn, in degrees. */
const ARC_DEPTH = 120;
const ARC_TILT = 7;

/** Where things sit in the rail, measured once and again on resize, so no frame has to ask the browser for layout. */
interface RailLayout {
  railWidth: number;
  setWidth: number;
  /** Each screen's centre, in px from the rail's left edge, before the row is moved. */
  centres: number[];
}

/** Lays the screens on a gentle arc: highest in the middle, sinking and turning outward towards the edges. */
function bendAlongArc(layout: RailLayout, shift: number, cards: (HTMLDivElement | null)[]) {
  const middle = layout.railWidth / 2;
  const reach = Math.max(layout.railWidth * 0.62, 420);
  cards.forEach((card, i) => {
    if (!card) return;
    const offset = Math.max(-1.6, Math.min(1.6, (layout.centres[i] + shift - middle) / reach));
    const drop = offset * offset * ARC_DEPTH;
    const tilt = offset * ARC_TILT;
    // No change of size: that would make the browser redraw each screen every frame.
    card.style.transform = `translate3d(0, ${drop.toFixed(2)}px, 0) rotate(${tilt.toFixed(3)}deg)`;
  });
}
/** The dashboard screens, gliding slowly to the left at a steady pace. */
function ScreenRail() {
  const reduceMotion = useReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const layout = useRef<RailLayout | null>(null);
  const x = useMotionValue(0);
  /** Frame time, evened out so one slow frame doesn't make the row lurch. */
  const step = useRef(16.7);
  // Nothing to draw while the hero is scrolled out of sight.
  const visible = useInView(railRef, { margin: "200px 0px" });

  // Hovering eases the row almost to a stop so a screen can be read.
  const pace = useSpring(1, { damping: 30, stiffness: 120 });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const measure = () => {
      layout.current = {
        railWidth: rail.clientWidth,
        setWidth: setRef.current?.offsetWidth ?? 0,
        // offsetLeft ignores transforms, so this is each slot's resting place in the row.
        centres: cards.current.map((card) => {
          const slot = card?.parentElement;
          return slot ? slot.offsetLeft + slot.offsetWidth / 2 : 0;
        }),
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    const current = layout.current;
    if (!current || !visible) return;
    if (current.setWidth && !reduceMotion) {
      const speed = DRIFT_SPEED * pace.get();
      step.current += (Math.min(delta, 50) - step.current) * 0.1;
      let next = x.get() - (speed * step.current) / 1000;
      if (next <= -current.setWidth) next += current.setWidth;
      x.set(next);
    }
    bendAlongArc(current, x.get(), cards.current);
  });

  const renderSet = (copy: number) => (
    <div ref={copy === 0 ? setRef : undefined} aria-hidden={copy > 0 || undefined} className="flex shrink-0">
      {SCREENS.map(({ key, label, icon: Icon, Mockup }, i) => (
        <figure key={key} className="shrink-0 w-[84vw] sm:w-[min(64vw,620px)] lg:w-[620px] pr-6 md:pr-10">
          <div
            ref={(el) => {
              cards.current[copy * SCREENS.length + i] = el;
            }}
            className="origin-[50%_120%] will-change-transform"
          >
          <div className="rounded-[1.35rem] bg-white/90 p-1.5 ring-1 ring-zinc-900/10 shadow-[0_50px_100px_-30px_rgba(24,24,27,0.42),0_20px_40px_-20px_rgba(24,24,27,0.22)] transition-transform duration-500 hover:-translate-y-2">
            <Mockup />
          </div>
          <figcaption className="mt-5 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-600 shadow-2xs">
              <Icon className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              {label}
            </span>
          </figcaption>
          </div>
        </figure>
      ))}
    </div>
  );

  return (
    <div
      ref={railRef}
      className={`relative ${reduceMotion ? "overflow-x-auto" : "overflow-hidden"}`}
      onPointerEnter={() => {
        pace.set(0.12);
      }}
      onPointerLeave={() => {
        pace.set(1);
      }}
    >
      <motion.div style={{ x }} className="flex w-max pl-6 pt-4 pb-32 will-change-transform">
        {renderSet(0)}
        {renderSet(1)}
      </motion.div>
      {/* Fades at the edges, drawn on top: a mask over a moving row costs a redraw every frame. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-[#F6F6F7] to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[7%] bg-gradient-to-l from-[#F6F6F7] to-transparent" />
    </div>
  );
}

export function Hero() {
  const rise = riseWhen(usePageSettled());
  return (
    <section className="relative overflow-hidden pt-14 sm:pt-20">
      {/* Soft lime light and a faint grid behind the headline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[560px] w-[1200px] -translate-x-1/2 bg-[radial-gradient(50%_50%_at_50%_30%,rgba(163,230,53,0.22),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] opacity-[0.35] bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_60%_55%_at_50%_0%,#000_40%,transparent_100%)]"
      />

      <div className="max-w-4xl mx-auto px-5 text-center">
        <motion.div {...rise(0)}>
          <Link
            href="#ai"
            className="group inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white py-1 pl-1 pr-3 text-xs font-semibold text-zinc-600 shadow-2xs hover:border-zinc-300 transition-colors"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] text-lime-400">
              <Sparkles className="h-3 w-3" />
              New
            </span>
            Make a store theme from any picture
            <ArrowRight className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <motion.h1
          {...rise(0.08)}
          className="mt-7 text-[2.6rem] sm:text-6xl md:text-7xl font-semibold tracking-[-0.035em] text-zinc-900 leading-[1.02]"
        >
          Your restaurant,
          <br />
          <span className="underline decoration-dotted decoration-[3px] sm:decoration-4 underline-offset-[10px] sm:underline-offset-[14px] decoration-lime-500">
            open online
          </span>{" "}
          in minutes.
        </motion.h1>

        <motion.p {...rise(0.16)} className="mt-7 text-base sm:text-xl text-zinc-500 max-w-2xl mx-auto leading-relaxed">
          Plato gives every restaurant its own ordering website, builds the menu from a photo, and runs orders, sales and
          design from one simple dashboard.
        </motion.p>

        <motion.div {...rise(0.24)} className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="btn-animate-dark inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-zinc-900 px-7 py-3.5 text-[15px] font-semibold text-white"
          >
            Start for free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/demo"
            className="btn-animate inline-flex w-full sm:w-auto items-center justify-center rounded-full border border-zinc-200 bg-white px-7 py-3.5 text-[15px] font-semibold text-zinc-900"
          >
            Browse store designs
          </Link>
        </motion.div>

        <motion.ul {...rise(0.32)} className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-zinc-500">
          {["No card needed", "Your own web address", "0% commission on orders"].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-lime-600" strokeWidth={2.5} />
              {item}
            </li>
          ))}
        </motion.ul>
      </div>

      <motion.div {...rise(0.4)} className="mt-10 sm:mt-14 pb-4 md:pb-8">
        <ScreenRail />
      </motion.div>
    </section>
  );
}

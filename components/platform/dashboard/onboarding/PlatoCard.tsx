"use client";

import React from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Check } from "lucide-react";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { BRAND_LABEL, maskedNumber, cvcLength, type CardBrand } from "./cardFormat";

export type CardFocus = "number" | "name" | "expiry" | "cvc" | null;
export type CardStatus = "idle" | "processing" | "approved";

interface PlatoCardProps {
  digits: string;
  name: string;
  expiry: string;
  cvc: string;
  brand: CardBrand;
  focus: CardFocus;
  status?: CardStatus;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const FACE =
  "absolute inset-0 overflow-hidden rounded-[1.4rem] text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/10 " +
  "bg-[radial-gradient(70%_120%_at_0%_0%,rgba(163,230,53,0.30),transparent_60%),radial-gradient(60%_120%_at_100%_100%,rgba(132,204,22,0.22),transparent_65%),linear-gradient(125deg,#09090b_0%,#1c1c21_55%,#10170a_100%)]";

const HIDDEN_BACK: React.CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

/** The field being typed into gets a soft lime outline on the card. */
function highlight(active: boolean) {
  return `rounded-lg px-2 py-1 -mx-2 -my-1 transition-all duration-300 ${active ? "bg-white/[0.07] ring-1 ring-lime-400/70" : "ring-1 ring-transparent"}`;
}

/** Each character drops in when it changes, like a split-flap board. */
function Ticker({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`inline-flex whitespace-pre ${className}`}>
      {text.split("").map((ch, i) => (
        <motion.span
          key={`${i}-${ch}`}
          initial={{ y: -7, opacity: 0, filter: "blur(2px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.28, ease: EASE }}
          className={`inline-block ${ch === "•" ? "text-white/45" : ""}`}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

/** A gold EMV chip with its contact pads. */
function Chip() {
  return (
    <svg viewBox="0 0 48 36" aria-hidden="true" className="h-9 w-12 drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]">
      <defs>
        <linearGradient id="plato-chip-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4c2" />
          <stop offset="0.28" stopColor="#f5d061" />
          <stop offset="0.55" stopColor="#c9962b" />
          <stop offset="0.78" stopColor="#f2cd5c" />
          <stop offset="1" stopColor="#a8761c" />
        </linearGradient>
        <linearGradient id="plato-chip-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(255,255,255,0.55)" />
          <stop offset="0.5" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="47" height="35" rx="7" fill="url(#plato-chip-gold)" stroke="#8a5d12" strokeOpacity="0.6" />
      <g stroke="#7a5210" strokeOpacity="0.55" strokeWidth="1.1" fill="none">
        <path d="M1 12h13c2 0 3 1 3 3v6c0 2-1 3-3 3H1" />
        <path d="M47 12H34c-2 0-3 1-3 3v6c0 2 1 3 3 3h13" />
        <path d="M17 1v10M31 1v10M17 35V25M31 35V25" />
        <rect x="17" y="11" width="14" height="14" rx="3" />
      </g>
      <rect x="0.5" y="0.5" width="47" height="17" rx="7" fill="url(#plato-chip-sheen)" />
    </svg>
  );
}

function Contactless() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 text-white/70" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M8.5 8.5a5 5 0 0 1 0 7" />
      <path d="M12 6a8.5 8.5 0 0 1 0 12" />
      <path d="M15.5 3.5a12 12 0 0 1 0 17" />
    </svg>
  );
}

function BrandMark({ brand }: { brand: CardBrand }) {
  return (
    <span className="flex h-8 min-w-[3.5rem] items-center justify-end">
      <AnimatePresence mode="popLayout" initial={false}>
        {brand !== "unknown" && (
          <motion.span
            key={brand}
            initial={{ opacity: 0, scale: 0.6, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="flex items-center"
          >
            {brand === "mastercard" ? (
              <span className="flex items-center" aria-label="Mastercard">
                <span className="h-7 w-7 rounded-full bg-[#eb001b]/90" />
                <span className="-ml-3 h-7 w-7 rounded-full bg-[#f79e1b]/90 mix-blend-screen" />
              </span>
            ) : (
              <span className="text-lg font-black italic tracking-tight text-white">{BRAND_LABEL[brand]}</span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * A Plato-branded payment card that fills in as the owner types, leans toward the pointer, and turns
 * over to show the security code while that field has focus.
 */
export function PlatoCard({ digits, name, expiry, cvc, brand, focus, status = "idle" }: PlatoCardProps) {
  const reduceMotion = useReducedMotion();
  const flipped = focus === "cvc";

  // Pointer position over the card, 0–1 on each axis; drives the tilt and the light on the surface.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [9, -9]), { stiffness: 160, damping: 18 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-12, 12]), { stiffness: 160, damping: 18 });
  const glareX = useTransform(px, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(py, [0, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.16), transparent 55%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width);
    py.set((e.clientY - box.top) / box.height);
  };
  const handleLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <motion.div
      className="w-full max-w-[22rem] mx-auto"
      style={{ perspective: 1200 }}
      initial={reduceMotion ? false : { opacity: 0, y: 24, rotateX: 18 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <motion.div className="@container relative aspect-[1.586] w-full" style={{ transformStyle: "preserve-3d", rotateX, rotateY }}>
        <motion.div
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 16, mass: 0.9 }}
        >
          {/* Front */}
          <div className={FACE} style={HIDDEN_BACK}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:radial-gradient(ellipse_80%_80%_at_30%_20%,#000_10%,transparent_90%)]"
            />
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border border-lime-400/15" />
            <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border border-lime-400/20" />
            <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: glare }} />

            {/* A sheen that sweeps across once on arrival, and keeps sweeping while the payment runs */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-[linear-gradient(100deg,transparent,rgba(217,249,157,0.18),transparent)]"
              initial={{ x: "0%" }}
              animate={{ x: status === "processing" ? ["0%", "400%"] : "400%" }}
              transition={
                status === "processing"
                  ? { duration: 1.1, ease: "easeInOut", repeat: Infinity }
                  : { duration: 1.4, ease: "easeInOut", delay: 0.6 }
              }
            />

            <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
              <div className="flex items-start justify-between">
                <PlatoWordmark className="h-8 w-auto text-lime-400" />
                <Contactless />
              </div>

              <div className="space-y-3">
                <Chip />
                <p className={`font-mono text-[clamp(0.8rem,5.6cqw,1.25rem)] tracking-[0.14em] tabular-nums whitespace-nowrap ${highlight(focus === "number")}`}>
                  <Ticker text={maskedNumber(digits, brand)} />
                </p>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div className={`min-w-0 ${highlight(focus === "name")}`}>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">Card holder</p>
                  <p className="truncate text-sm font-semibold uppercase tracking-[0.08em]">
                    {name.trim() ? <Ticker text={name.toUpperCase()} /> : <span className="text-white/45">YOUR NAME</span>}
                  </p>
                </div>
                <div className={`shrink-0 ${highlight(focus === "expiry")}`}>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">Expires</p>
                  <p className="font-mono text-sm font-semibold tabular-nums">
                    {expiry ? <Ticker text={expiry} /> : <span className="text-white/45">MM/YY</span>}
                  </p>
                </div>
                <BrandMark brand={brand} />
              </div>
            </div>

            <AnimatePresence>
              {status === "approved" && (
                <motion.div
                  className="absolute inset-0 flex items-center justify-center bg-zinc-950/55 backdrop-blur-[2px]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 18 }}
                    className="flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 text-sm font-bold text-zinc-900 shadow-[0_10px_30px_-6px_rgba(163,230,53,0.8)]"
                  >
                    <Check className="h-4 w-4" strokeWidth={3.5} /> Approved
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Back */}
          <div className={FACE} style={{ ...HIDDEN_BACK, transform: "rotateY(180deg)" }}>
            <div className="mt-6 h-11 w-full bg-black/80" />
            <div className="px-5 sm:px-6 mt-5">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45 text-right mb-1">Security code</p>
              <div className="flex items-center rounded-md overflow-hidden">
                <div className="h-10 flex-1 bg-[repeating-linear-gradient(-45deg,#f4f4f5_0_6px,#e4e4e7_6px_12px)]" />
                <div className="h-10 w-16 bg-white flex items-center justify-center font-mono text-sm font-bold text-zinc-900 tabular-nums ring-2 ring-inset ring-lime-400">
                  <Ticker text={cvc.padEnd(cvcLength(brand), "•")} className="[&>span]:!text-zinc-900" />
                </div>
              </div>
            </div>
            <div className="absolute inset-x-5 sm:inset-x-6 bottom-5 flex items-end justify-between">
              <p className="max-w-[12rem] text-[9px] leading-snug text-white/40">
                Plato billing card. Your details are checked in your browser and are never stored by Plato.
              </p>
              <PlatoWordmark className="h-6 w-auto text-lime-400/80" />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* A soft shadow on the "table" that stays put while the card leans */}
      <div aria-hidden="true" className="mx-auto mt-4 h-3 w-3/4 rounded-[100%] bg-black/25 blur-md" />
    </motion.div>
  );
}

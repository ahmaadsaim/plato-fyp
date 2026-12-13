"use client";

import React, { useEffect, useRef, useState } from "react";
import { BellRing, ChefHat, CheckCircle2, Clock, Flame, Monitor, Store } from "lucide-react";
import type { OrderStatus, SaleOrder } from "@/lib/orders/repository";
import { useLiveOrders } from "./useLiveOrders";
import { nextStep } from "./orderFlow";

const COLUMNS: { id: string; title: string; statuses: OrderStatus[]; Icon: typeof ChefHat }[] = [
  { id: "new", title: "New", statuses: ["pending", "confirmed"], Icon: BellRing },
  { id: "cooking", title: "Preparing", statuses: ["preparing"], Icon: Flame },
  { id: "ready", title: "Ready", statuses: ["ready"], Icon: CheckCircle2 },
];

/** Minutes the order has been waiting, coloured once it runs late. */
function elapsed(iso: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  const tone = minutes >= 20 ? "bg-red-100 text-red-700" : minutes >= 10 ? "bg-amber-100 text-amber-800" : "bg-[var(--pos-soft)] text-[color:var(--pos-muted)]";
  const text = minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return { text, tone };
}

function typeOf(order: SaleOrder) {
  if (order.source === "online") return order.fulfilment === "pickup" ? "Pickup" : "Delivery";
  return order.instructions.startsWith("Dine-in") ? "Dine-in" : "Takeaway";
}

/** A short two-note chime, made in the browser so no sound file is needed. */
function chime() {
  try {
    const audio = new AudioContext();
    [880, 1320].forEach((frequency, i) => {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + i * 0.18 + 0.3);
      tone.connect(gain).connect(audio.destination);
      tone.start(audio.currentTime + i * 0.18);
      tone.stop(audio.currentTime + i * 0.18 + 0.32);
    });
    setTimeout(() => audio.close(), 1000);
  } catch {}
}

/**
 * The kitchen display: open tickets in three columns, oldest first, each moved along with one tap.
 * Fills its parent's height; each column scrolls on its own. Put it inside a `BrandScope` for the store's colours.
 */
export function KdsBoard({ slug, sound = false }: { slug: string; sound?: boolean }) {
  const { data, error, busy, fresh, move, markSeen } = useLiveOrders(slug);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Ring when a new ticket comes in.
  const rung = useRef(0);
  useEffect(() => {
    if (sound && fresh.size > rung.current) chime();
    rung.current = fresh.size;
  }, [fresh, sound]);

  if (!data) return <p className="p-6 text-sm text-[color:var(--pos-muted)]">{error ?? "Loading tickets..."}</p>;

  const open = data.orders.filter((o) => COLUMNS.some((c) => c.statuses.includes(o.status)));

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-3">
        {COLUMNS.map((column) => {
          // Oldest first: the kitchen works from the top.
          const tickets = open.filter((o) => column.statuses.includes(o.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return (
            <section key={column.id} aria-label={column.title} className="flex min-h-0 flex-col rounded-[var(--pos-radius)] border border-[color:var(--pos-line)] bg-[var(--pos-soft)]">
              <header className="flex items-center justify-between gap-2 border-b border-[color:var(--pos-line)] px-4 py-3">
                <h3 className="flex items-center gap-2 text-base font-bold" style={{ fontFamily: "var(--pos-heading)" }}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-[var(--pos-radius-btn)] bg-[var(--pos-btn)] text-[color:var(--pos-on-btn)]"><column.Icon className="h-3.5 w-3.5" /></span>
                  {column.title}
                </h3>
                <span className="rounded-full bg-[var(--pos-card)] px-2.5 py-0.5 text-xs font-bold ring-1 ring-[color:var(--pos-line)]">{tickets.length}</span>
              </header>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                {tickets.length === 0 && <p className="py-10 text-center text-xs text-[color:var(--pos-muted)]">No tickets</p>}
                {tickets.map((order) => {
                  const step = nextStep(order);
                  const time = elapsed(order.createdAt, now);
                  const isNew = order.status === "pending";
                  const note = order.source === "pos" ? order.instructions.replace(/^(Dine-in( · Table [^·]+)?|Takeaway)( · )?/, "") : order.instructions;
                  const table = order.instructions.match(/Table ([^·]+)/)?.[1]?.trim();
                  return (
                    <article
                      key={order.id}
                      onPointerDown={() => markSeen(order.id)}
                      className={`overflow-hidden rounded-[var(--pos-radius)] border bg-[var(--pos-card)] shadow-2xs ${isNew ? "border-amber-400" : "border-[color:var(--pos-line)]"} ${fresh.has(order.id) ? "ring-2 ring-[color:var(--pos-btn)]" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-dashed border-[color:var(--pos-line)] px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-xl font-bold leading-tight" style={{ fontFamily: "var(--pos-heading)" }}>#{order.number}</p>
                          <p className="flex items-center gap-1 truncate text-[11px] font-semibold text-[color:var(--pos-muted)]">
                            {order.source === "pos" ? <Monitor className="h-3 w-3" /> : <Store className="h-3 w-3" />}
                            {typeOf(order)}
                            {table ? ` · Table ${table}` : ""} · {order.customerName}
                          </p>
                        </div>
                        <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${time.tone}`}>
                          <Clock className="h-3 w-3" />
                          {time.text}
                        </span>
                      </div>
                      <ul className="space-y-1.5 px-3.5 py-3">
                        {order.items.map((item) => (
                          <li key={item.name} className="text-[15px] leading-snug">
                            <b className="mr-1.5 inline-block min-w-6 rounded bg-[var(--pos-btn)] px-1 text-center text-xs font-extrabold text-[color:var(--pos-on-btn)]">{item.quantity}</b>
                            <span className="font-semibold">{item.name}</span>
                            {item.instructions && <span className="ml-8 block text-xs font-semibold text-amber-700">{item.instructions}</span>}
                          </li>
                        ))}
                      </ul>
                      {note && <p className="mx-3.5 mb-3 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900">{note}</p>}
                      {step && (
                        <button
                          type="button"
                          disabled={busy === order.id}
                          onClick={() => move(order, step.status)}
                          className={`flex w-full items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-50 ${
                            isNew ? "bg-amber-400 text-black hover:bg-amber-300" : "bg-[var(--pos-btn)] text-[color:var(--pos-on-btn)] hover:brightness-110"
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {order.status === "ready" ? (order.fulfilment === "pickup" ? "Bump · collected" : "Bump · sent out") : step.action}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

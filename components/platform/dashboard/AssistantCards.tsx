"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Clock, ShoppingBag, TrendingUp, UtensilsCrossed } from "lucide-react";
import type { AssistantCard } from "@/lib/ai/tools/types";

const STATUS: Record<string, { label: string; pill: string }> = {
  pending: { label: "New", pill: "bg-amber-100 text-amber-800" },
  confirmed: { label: "Accepted", pill: "bg-sky-100 text-sky-800" },
  preparing: { label: "Preparing", pill: "bg-violet-100 text-violet-800" },
  ready: { label: "Ready", pill: "bg-indigo-100 text-indigo-800" },
  out_for_delivery: { label: "On the way", pill: "bg-blue-100 text-blue-800" },
  completed: { label: "Completed", pill: "bg-lime-100 text-lime-800" },
  cancelled: { label: "Cancelled", pill: "bg-zinc-200 text-zinc-600" },
};

function ago(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
}

const money = (symbol: string, value: number) => `${symbol} ${value.toLocaleString("en", { maximumFractionDigits: 2 })}`;

/** Details the assistant found, drawn as a card so the written answer can stay short. */
function MenuCardView({ card, storeSlug, onOpenProducts }: { card: Extract<AssistantCard, { type: "menu" }>; storeSlug: string; onOpenProducts: () => void }) {
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");
  const groups = card.items.reduce<Record<string, typeof card.items>>((all, item) => ((all[item.category] ??= []).push(item), all), {});
  const add = async () => {
    setState("saving");
    try {
      const response = await fetch("/api/assistant/menu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeSlug, items: card.items }) });
      setState(response.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center gap-2 border-b border-zinc-100 px-3.5 py-2.5">
        <UtensilsCrossed className="h-4 w-4 text-zinc-500" />
        <span className="text-xs font-bold text-zinc-900">{card.items.length} dishes from your menu card</span>
      </div>
      <div className="max-h-72 overflow-y-auto">
        {Object.entries(groups).map(([category, items]) => (
          <div key={category}>
            <p className="bg-zinc-50 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-zinc-500">{category}</p>
            <ul className="divide-y divide-zinc-100">
              {items.map((item, index) => (
                <li key={index} className="flex items-start justify-between gap-3 px-3.5 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-zinc-900">{item.name}</span>
                    {item.description && <span className="block truncate text-[11px] text-zinc-500">{item.description}</span>}
                  </span>
                  <span className="shrink-0 text-sm font-bold text-zinc-900">{money(card.symbol, item.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-100 p-3">
        {state === "done" ? (
          <p className="flex items-center justify-between gap-2 text-xs font-bold text-lime-700">
            <span className="flex items-center gap-1.5"><Check className="h-4 w-4" /> Added to your menu</span>
            <button type="button" onClick={onOpenProducts} className="inline-flex items-center gap-1 text-zinc-900 hover:underline cursor-pointer">Open Products <ArrowRight className="h-3.5 w-3.5" /></button>
          </p>
        ) : (
          <>
            <button type="button" onClick={add} disabled={state === "saving"} className="w-full rounded-full bg-zinc-900 py-2 text-xs font-bold text-white disabled:opacity-60 cursor-pointer">
              {state === "saving" ? "Adding…" : `Add ${card.items.length} dishes to my menu`}
            </button>
            {state === "error" && <p className="mt-2 text-[11px] text-red-600">Could not add them. Please try again.</p>}
          </>
        )}
      </div>
    </div>
  );
}

export function AssistantCardView({ card, onOpenSales, storeSlug, onOpenProducts }: { card: AssistantCard; onOpenSales: (panel: "sales" | "orders") => void; storeSlug: string; onOpenProducts: () => void }) {
  if (card.type === "menu") return <MenuCardView card={card} storeSlug={storeSlug} onOpenProducts={onOpenProducts} />;
  const panel = card.type === "orders" ? "orders" : "sales";
  const open = (
    <button type="button" onClick={() => onOpenSales(panel)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 hover:underline cursor-pointer">
      Open the {panel === "orders" ? "Orders" : "Sales"} panel <ArrowRight className="h-3.5 w-3.5" />
    </button>
  );

  if (card.type === "orders") {
    return (
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center gap-2 border-b border-zinc-100 px-3.5 py-2.5">
          <ShoppingBag className="h-4 w-4 text-zinc-500" />
          <span className="text-xs font-bold text-zinc-900">{card.total} {card.total === 1 ? "order" : "orders"}</span>
          {card.total > card.orders.length && <span className="text-[11px] text-zinc-500">showing the newest {card.orders.length}</span>}
        </div>
        {card.orders.length === 0 ? (
          <p className="px-3.5 py-4 text-xs text-zinc-500">Nothing here right now.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {card.orders.map((order) => {
              const status = STATUS[order.status] ?? { label: order.status, pill: "bg-zinc-100 text-zinc-700" };
              return (
                <li key={order.number} className="px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-bold text-zinc-900">
                      <span className="text-zinc-400">#{order.number}</span> {order.customer}
                    </span>
                    <span className="shrink-0 text-sm font-bold text-zinc-900">{money(card.symbol, order.total)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${status.pill}`}>{status.label}</span>
                    <span className="flex items-center gap-1 text-[11px] text-zinc-500"><Clock className="h-3 w-3" />{ago(order.placed)}</span>
                  </div>
                  {order.items && <p className="mt-1 truncate text-[11px] text-zinc-500">{order.items}</p>}
                </li>
              );
            })}
          </ul>
        )}
        <div className="border-t border-zinc-100 px-3.5 pb-3">{open}</div>
      </div>
    );
  }

  const top = Math.max(1, ...card.days.map((d) => d.revenue));
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white p-3.5">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-zinc-500" />
        <span className="text-xs font-bold text-zinc-900">Sales</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {[
          ["Today", money(card.symbol, card.today.revenue), `${card.today.orders} ${card.today.orders === 1 ? "order" : "orders"}`],
          ["Last 7 days", money(card.symbol, card.week.revenue), `${card.week.orders} ${card.week.orders === 1 ? "order" : "orders"}`],
          ["Average order", money(card.symbol, card.week.average), "this week"],
          ["Waiting for you", String(card.waiting), "new orders to accept"],
        ].map(([label, value, hint]) => (
          <div key={label} className="rounded-xl bg-zinc-50 px-3 py-2">
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{label}</dt>
            <dd className="text-sm font-bold text-zinc-900">{value}</dd>
            <p className="text-[10px] text-zinc-500">{hint}</p>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex h-14 items-end gap-1.5" role="img" aria-label="Revenue for each of the last 7 days">
        {card.days.map((day) => (
          <span key={day.label} className="flex h-full flex-1 flex-col justify-end">
            <span className="w-full rounded-t bg-lime-400" style={{ height: `${Math.max(day.revenue ? 6 : 2, (day.revenue / top) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 text-[9px] text-zinc-400">
        {card.days.map((day) => <span key={day.label} className="flex-1 text-center">{day.label.slice(0, 3)}</span>)}
      </div>
      {open}
    </div>
  );
}

/**
 * Shows a written answer with its simple formatting (bold, lists, line breaks) instead of the raw symbols.
 * Deliberately small: it never builds HTML from the text.
 */
export function RichText({ text }: { text: string }) {
  const inline = (line: string) =>
    line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={index} className="font-semibold text-zinc-900">{part.slice(2, -2)}</strong>;
      if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-zinc-100 px-1 py-0.5 text-[12px]">{part.slice(1, -1)}</code>;
      return part;
    });

  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`l${blocks.length}`} className="ml-4 list-disc space-y-1">
        {list.map((item, index) => <li key={index}>{inline(item)}</li>)}
      </ul>
    );
    list = [];
  };
  for (const line of text.split("\n")) {
    const item = line.match(/^\s*[-*•]\s+(.*)$/);
    if (item) list.push(item[1]);
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`}>{inline(line.replace(/^#{1,3}\s+/, ""))}</p>);
    }
  }
  flush();
  return <div className="space-y-2">{blocks}</div>;
}

"use client";

import React from "react";
import { ArrowRight, Clock, Monitor, Receipt, ShoppingBag, Store, TrendingUp, Trophy } from "lucide-react";
import { getSalesAction } from "@/app/actions/orders";
import type { SalesData } from "@/lib/orders/repository";
import { useLiveData } from "@/components/platform/orders/useLiveOrders";
import { formatMoney } from "@/components/platform/orders/orderFlow";
import { LiveBadge } from "@/components/platform/orders/LiveBadge";

/** How the store is doing: revenue, the week, where sales come from and what sells best. Orders live in their own tab. */
export function SalesView({ slug, storeName, onOpenOrders }: { slug: string; storeName: string; onOpenOrders: () => void }) {
  const { data, error } = useLiveData<SalesData>(slug, getSalesAction);

  if (!data) {
    return (
      <div className="max-w-5xl space-y-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Sales</h2>
        <p className="text-sm text-zinc-500">{error ?? "Loading your sales..."}</p>
      </div>
    );
  }

  const money = (n: number) => formatMoney(data.symbol, n);
  const top = Math.max(1, ...data.days.map((d) => d.revenue));
  const channelTotal = Math.max(1, data.channels.reduce((sum, c) => sum + c.revenue, 0));
  const bestTop = Math.max(1, ...data.topItems.map((t) => t.quantity));

  const stats = [
    { label: "Revenue", value: money(data.revenue), note: `${money(data.today.revenue)} today`, Icon: TrendingUp, tint: "bg-lime-100 text-lime-700" },
    { label: "Orders", value: String(data.orderCount), note: `${data.today.orders} today`, Icon: ShoppingBag, tint: "bg-sky-100 text-sky-700" },
    { label: "Average order", value: money(data.average), note: "per order", Icon: Receipt, tint: "bg-violet-100 text-violet-700" },
    { label: "Waiting for you", value: String(data.waiting), note: data.waiting ? "new orders to accept" : "all caught up", Icon: Clock, tint: "bg-amber-100 text-amber-700" },
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Sales</h2>
          <p className="text-xs text-zinc-500">How {storeName} is doing</p>
        </div>
        <LiveBadge />
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, note, Icon, tint }) => (
          <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tint}`}><Icon className="h-4 w-4" /></span>
            <p className="mt-3 text-xl font-extrabold tracking-tight text-zinc-900">{value}</p>
            <p className="text-xs font-semibold text-zinc-700">{label}</p>
            <p className="text-[11px] text-zinc-400">{note}</p>
          </div>
        ))}
      </div>

      {data.waiting > 0 && (
        <button
          type="button"
          onClick={onOpenOrders}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
        >
          <span>{data.waiting === 1 ? "1 new order is" : `${data.waiting} new orders are`} waiting to be accepted</span>
          <span className="flex items-center gap-1 text-xs font-bold">Open orders <ArrowRight className="h-3.5 w-3.5" /></span>
        </button>
      )}

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-bold text-zinc-900">Last 7 days</h3>
          <span className="text-[11px] text-zinc-400">Revenue per day</span>
        </div>
        <div className="mt-4 flex h-36 items-end gap-2 sm:gap-4" role="img" aria-label="Revenue for the last 7 days">
          {data.days.map((day, index) => (
            <div key={day.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${day.label}: ${money(day.revenue)}, ${day.orders} orders`}>
              <span className="text-[10px] font-semibold text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100">{day.revenue ? money(day.revenue) : ""}</span>
              <span
                className={`w-full max-w-12 rounded-t-lg transition-all ${index === data.days.length - 1 ? "bg-lime-500" : "bg-lime-200 group-hover:bg-lime-400"}`}
                style={{ height: `${Math.max(day.revenue ? 6 : 2, (day.revenue / top) * 100)}%`, minHeight: 3 }}
              />
              <span className={`text-[11px] ${index === data.days.length - 1 ? "font-bold text-zinc-900" : "text-zinc-400"}`}>{day.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-bold text-zinc-900">Where sales come from</h3>
          <ul className="mt-4 space-y-4">
            {data.channels.map((c) => {
              const Icon = c.source === "pos" ? Monitor : Store;
              const share = Math.round((c.revenue / channelTotal) * 100);
              return (
                <li key={c.source}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-semibold text-zinc-800">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600"><Icon className="h-3.5 w-3.5" /></span>
                      {c.source === "pos" ? "POS (in store)" : "Online store"}
                    </span>
                    <span className="text-right">
                      <span className="block font-extrabold text-zinc-900">{money(c.revenue)}</span>
                      <span className="block text-[11px] text-zinc-400">{c.orders} orders</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div className={`h-full rounded-full ${c.source === "pos" ? "bg-zinc-900" : "bg-lime-500"}`} style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900"><Trophy className="h-4 w-4 text-lime-600" />Best sellers</h3>
          {data.topItems.length === 0 ? (
            <p className="mt-4 text-xs text-zinc-500">Your best selling dishes show up here after your first orders.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {data.topItems.map((item, index) => (
                <li key={item.name} className="text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="w-4 shrink-0 text-xs font-bold text-zinc-400">{index + 1}</span>
                      <span className="truncate font-semibold text-zinc-800">{item.name}</span>
                    </span>
                    <span className="shrink-0 text-xs text-zinc-500"><b className="font-bold text-zinc-900">{item.quantity}</b> sold · {money(item.revenue)}</span>
                  </div>
                  <div className="ml-6 mt-1.5 h-1 overflow-hidden rounded-full bg-zinc-100">
                    <div className="h-full rounded-full bg-lime-400" style={{ width: `${(item.quantity / bestTop) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

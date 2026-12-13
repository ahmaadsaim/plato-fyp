"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, MapPin, Monitor, Phone, Search, ShoppingBag, Store, XCircle } from "lucide-react";
import type { SaleOrder } from "@/lib/orders/repository";
import { useLiveOrders } from "@/components/platform/orders/useLiveOrders";
import { ago, formatMoney, nextStep, paymentOf, STATUS_LABEL, STATUS_PILL } from "@/components/platform/orders/orderFlow";
import { LiveBadge } from "@/components/platform/orders/LiveBadge";

const FILTERS = [
  { id: "all", label: "All", match: () => true },
  { id: "new", label: "New", match: (o: SaleOrder) => o.status === "pending" },
  { id: "active", label: "In progress", match: (o: SaleOrder) => ["confirmed", "preparing", "ready", "out_for_delivery"].includes(o.status) },
  { id: "done", label: "Completed", match: (o: SaleOrder) => o.status === "completed" },
  { id: "cancelled", label: "Cancelled", match: (o: SaleOrder) => o.status === "cancelled" },
] as const;

const CHANNELS = [
  { id: "all", label: "All channels" },
  { id: "online", label: "Online store" },
  { id: "pos", label: "POS" },
] as const;

/** Every order the store takes, online and at the till, with a way to move each one along. */
export function OrdersView({ slug, storeName }: { slug: string; storeName: string }) {
  const { data, error, busy, fresh, move, markSeen } = useLiveOrders(slug);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  if (!data) {
    return (
      <div className="max-w-5xl space-y-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Orders</h2>
        <p className="text-sm text-zinc-500">{error ?? "Loading your orders..."}</p>
      </div>
    );
  }

  const money = (n: number) => formatMoney(data.symbol, n);
  const q = query.trim().toLowerCase();
  const inScope = data.orders.filter(
    (o) =>
      (channel === "all" || o.source === channel) &&
      (!q || o.customerName.toLowerCase().includes(q) || o.customerPhone.includes(q) || String(o.number).includes(q))
  );
  const visible = inScope.filter(FILTERS.find((f) => f.id === filter)!.match);

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Orders</h2>
          <p className="text-xs text-zinc-500">Orders placed on {storeName} and at the till</p>
        </div>
        <LiveBadge />
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">{error}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Order filter">
          {FILTERS.map((f) => {
            const count = inScope.filter(f.match).length;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                  filter === f.id ? "bg-zinc-900 text-white" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900"
                }`}
              >
                {f.label} <span className={filter === f.id ? "text-white/60" : "text-zinc-400"}>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <label className="relative">
            <span className="sr-only">Find an order</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, phone or #"
              className="w-40 rounded-full border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-lime-500 focus:outline-none"
            />
          </label>
          <select
            aria-label="Channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value as typeof channel)}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 focus:border-lime-500 focus:outline-none cursor-pointer"
          >
            {CHANNELS.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-zinc-300" />
          <p className="mt-3 text-sm font-semibold text-zinc-800">{data.orders.length ? "No orders here" : "No orders yet"}</p>
          <p className="mt-1 text-xs text-zinc-500">
            {data.orders.length ? "Try another filter." : "When a customer orders on your store, or you ring one up on the POS, it shows up here straight away."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {visible.map((order) => {
            const step = nextStep(order);
            const isExpanded = open === order.id;
            const pay = paymentOf(order);
            const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
            const SourceIcon = order.source === "pos" ? Monitor : Store;
            return (
              <li key={order.id} className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition-colors ${order.status === "pending" ? "border-amber-300" : "border-zinc-200"}`}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(isExpanded ? null : order.id);
                    markSeen(order.id);
                  }}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left cursor-pointer hover:bg-zinc-50/60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-xs font-extrabold text-zinc-700">#{order.number}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-zinc-900">{order.customerName}</span>
                      {fresh.has(order.id) && <span className="rounded-full bg-lime-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-black">New</span>}
                    </span>
                    <span className="flex items-center gap-1 truncate text-xs text-zinc-500">
                      <SourceIcon className="h-3 w-3 shrink-0 text-zinc-400" aria-label={order.source === "pos" ? "POS" : "Online"} />
                      {itemCount} {itemCount === 1 ? "item" : "items"} · {ago(order.createdAt)} · {pay.label}
                    </span>
                  </span>
                  <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline ${STATUS_PILL[order.status]}`}>{STATUS_LABEL[order.status]}</span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-extrabold text-zinc-900">{money(order.total)}</span>
                    <span className={`block text-[10px] font-semibold ${order.paymentStatus === "paid" ? "text-lime-700" : "text-zinc-400"}`}>{order.paymentStatus === "paid" ? "Paid" : "Unpaid"}</span>
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </button>

                {isExpanded && (
                  <div className="space-y-4 border-t border-zinc-100 bg-zinc-50/50 px-4 py-4">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold sm:hidden ${STATUS_PILL[order.status]}`}>{STATUS_LABEL[order.status]}</span>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <h4 className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">Customer</h4>
                        {order.customerPhone && (
                          <a href={`tel:${order.customerPhone}`} className="flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:underline"><Phone className="h-3.5 w-3.5 text-zinc-400" />{order.customerPhone}</a>
                        )}
                        <p className="flex items-start gap-2 text-sm text-zinc-700">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          {order.fulfilment === "pickup" ? "Collected at the counter" : order.address || "No address"}
                        </p>
                        {order.instructions && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Note: {order.instructions}</p>}
                        <p className="flex items-center gap-2 text-xs text-zinc-500"><pay.Icon className="h-3.5 w-3.5 text-zinc-400" />{pay.label} · {order.source === "pos" ? "Rung up on the POS" : "Ordered online"}</p>
                      </div>
                      <div>
                        <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-zinc-400">Items</h4>
                        <ul className="divide-y divide-zinc-100 rounded-xl bg-white ring-1 ring-zinc-200">
                          {order.items.map((item) => (
                            <li key={item.name} className="flex justify-between gap-3 px-3 py-2 text-sm">
                              <span className="text-zinc-800"><b className="font-bold">{item.quantity}×</b> {item.name}{item.instructions && <small className="block text-[11px] text-zinc-400">{item.instructions}</small>}</span>
                              <span className="shrink-0 font-semibold text-zinc-900">{money(item.lineTotal)}</span>
                            </li>
                          ))}
                          <li className="flex justify-between px-3 py-1.5 text-xs text-zinc-500"><span>Subtotal</span><span>{money(order.subtotal)}</span></li>
                          {order.fulfilment === "delivery" && (
                            <li className="flex justify-between px-3 py-1.5 text-xs text-zinc-500"><span>Delivery</span><span>{order.deliveryFee ? money(order.deliveryFee) : "Free"}</span></li>
                          )}
                          <li className="flex justify-between px-3 py-2 text-sm font-extrabold text-zinc-900"><span>Total</span><span>{money(order.total)}</span></li>
                        </ul>
                      </div>
                    </div>

                    {step && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busy === order.id}
                          onClick={() => move(order, step.status)}
                          className="flex items-center gap-1.5 rounded-full bg-lime-500 px-4 py-2 text-xs font-bold text-black hover:bg-lime-400 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {step.action}
                        </button>
                        <button
                          type="button"
                          disabled={busy === order.id}
                          onClick={() => window.confirm(`Cancel order #${order.number}?`) && move(order, "cancelled")}
                          className="flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-600 hover:border-red-300 hover:text-red-600 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel order
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

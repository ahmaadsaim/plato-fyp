"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Banknote, CheckCircle2, ChevronDown, Clock, CreditCard, MapPin, MessageCircle, Phone, Receipt, ShoppingBag, TrendingUp, XCircle } from "lucide-react";
import { getSalesAction, updateOrderStatusAction } from "@/app/actions/orders";
import type { OrderStatus, SaleOrder, SalesData } from "@/lib/orders/repository";

const FLOW: { status: OrderStatus; label: string; action: string }[] = [
  { status: "pending", label: "New", action: "Accept order" },
  { status: "confirmed", label: "Accepted", action: "Start preparing" },
  { status: "preparing", label: "Preparing", action: "Mark ready" },
  { status: "ready", label: "Ready", action: "Out for delivery" },
  { status: "out_for_delivery", label: "On the way", action: "Mark completed" },
  { status: "completed", label: "Completed", action: "" },
  { status: "cancelled", label: "Cancelled", action: "" },
];

const PILL: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  preparing: "bg-violet-100 text-violet-800",
  ready: "bg-indigo-100 text-indigo-800",
  out_for_delivery: "bg-blue-100 text-blue-800",
  completed: "bg-lime-100 text-lime-800",
  cancelled: "bg-zinc-200 text-zinc-600",
};

const FILTERS = [
  { id: "all", label: "All", match: () => true },
  { id: "new", label: "New", match: (o: SaleOrder) => o.status === "pending" },
  { id: "active", label: "In progress", match: (o: SaleOrder) => ["confirmed", "preparing", "ready", "out_for_delivery"].includes(o.status) },
  { id: "done", label: "Completed", match: (o: SaleOrder) => o.status === "completed" },
  { id: "cancelled", label: "Cancelled", match: (o: SaleOrder) => o.status === "cancelled" },
] as const;

const PAYMENT: Record<string, { label: string; Icon: typeof Banknote }> = {
  cod: { label: "Cash on delivery", Icon: Banknote },
  card: { label: "Card", Icon: CreditCard },
  whatsapp: { label: "WhatsApp order", Icon: MessageCircle },
};

function ago(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
}

/** Orders customers place on the store, with the week's totals and a way to move each order along. */
export function SalesView({ slug, storeName }: { slug: string; storeName: string }) {
  const [data, setData] = useState<SalesData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  const show = useCallback((result: Awaited<ReturnType<typeof getSalesAction>>) => {
    if (!result.success) return setError(result.error);
    setError(null);
    const ids = new Set(result.data.orders.map((o) => o.id));
    // After the first load, anything not seen before arrived while the page was open.
    if (seen.current) {
      const arrived = [...ids].filter((id) => !seen.current!.has(id));
      if (arrived.length) setFresh((current) => new Set([...current, ...arrived]));
    }
    seen.current = ids;
    setData(result.data);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => getSalesAction(slug).then((result) => !cancelled && show(result));
    refresh();

    // The server says "changed" the moment an order arrives or is updated, so nothing waits for a timer.
    const live = new EventSource(`/api/sales/stream?slug=${encodeURIComponent(slug)}`);
    live.onmessage = (event) => event.data === "changed" && refresh();
    // After a dropped connection the browser reconnects by itself; catch up on what was missed.
    live.onopen = () => refresh();
    // A slow check as a safety net, for example when a proxy blocks the live line.
    const timer = setInterval(refresh, 60000);
    return () => {
      cancelled = true;
      live.close();
      clearInterval(timer);
    };
  }, [slug, show]);

  const move = async (order: SaleOrder, status: OrderStatus) => {
    setBusy(order.id);
    const result = await updateOrderStatusAction(slug, order.id, status);
    if (!result.success) setError(result.error);
    show(await getSalesAction(slug));
    setBusy(null);
  };

  if (!data) {
    return (
      <div className="max-w-5xl space-y-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">Sales</h2>
        <p className="text-sm text-zinc-500">{error ?? "Loading your sales..."}</p>
      </div>
    );
  }

  const money = (n: number) => `${data.symbol} ${n.toLocaleString("en", { maximumFractionDigits: 2 })}`;
  const visible = data.orders.filter(FILTERS.find((f) => f.id === filter)!.match);
  const top = Math.max(1, ...data.days.map((d) => d.revenue));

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
          <p className="text-xs text-zinc-500">Orders placed on {storeName}</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-zinc-600 shadow-2xs ring-1 ring-zinc-200">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-lime-500" /></span>
          Live
        </span>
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

      <section className="space-y-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Order filter">
          {FILTERS.map((f) => {
            const count = data.orders.filter(f.match).length;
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

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-semibold text-zinc-800">{data.orders.length ? "No orders here" : "No sales yet"}</p>
            <p className="mt-1 text-xs text-zinc-500">
              {data.orders.length ? "Try another filter." : "When a customer places an order on your store, it shows up here straight away."}
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {visible.map((order) => {
              const step = FLOW.find((f) => f.status === order.status)!;
              const isOpen = open === order.id;
              const pay = PAYMENT[order.paymentMethod] ?? PAYMENT.cod;
              const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <li key={order.id} className={`overflow-hidden rounded-2xl border bg-white shadow-2xs transition-colors ${order.status === "pending" ? "border-amber-300" : "border-zinc-200"}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(isOpen ? null : order.id);
                      setFresh((current) => {
                        const next = new Set(current);
                        next.delete(order.id);
                        return next;
                      });
                    }}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left cursor-pointer hover:bg-zinc-50/60"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-xs font-extrabold text-zinc-700">#{order.number}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-zinc-900">{order.customerName}</span>
                        {fresh.has(order.id) && <span className="rounded-full bg-lime-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-black">New</span>}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {itemCount} {itemCount === 1 ? "item" : "items"} · {ago(order.createdAt)} · {pay.label}
                      </span>
                    </span>
                    <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline ${PILL[order.status]}`}>{step.label}</span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-extrabold text-zinc-900">{money(order.total)}</span>
                      <span className={`block text-[10px] font-semibold ${order.paymentStatus === "paid" ? "text-lime-700" : "text-zinc-400"}`}>{order.paymentStatus === "paid" ? "Paid" : "Unpaid"}</span>
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>

                  {isOpen && (
                    <div className="space-y-4 border-t border-zinc-100 bg-zinc-50/50 px-4 py-4">
                      <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold sm:hidden ${PILL[order.status]}`}>{step.label}</span>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-wide text-zinc-400">Customer</h4>
                          <a href={`tel:${order.customerPhone}`} className="flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:underline"><Phone className="h-3.5 w-3.5 text-zinc-400" />{order.customerPhone}</a>
                          <p className="flex items-start gap-2 text-sm text-zinc-700"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />{order.address || "No address"}</p>
                          {order.instructions && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Note: {order.instructions}</p>}
                          <p className="flex items-center gap-2 text-xs text-zinc-500"><pay.Icon className="h-3.5 w-3.5 text-zinc-400" />{pay.label}</p>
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
                            <li className="flex justify-between px-3 py-1.5 text-xs text-zinc-500"><span>Delivery</span><span>{order.deliveryFee ? money(order.deliveryFee) : "Free"}</span></li>
                            <li className="flex justify-between px-3 py-2 text-sm font-extrabold text-zinc-900"><span>Total</span><span>{money(order.total)}</span></li>
                          </ul>
                        </div>
                      </div>

                      {order.status !== "completed" && order.status !== "cancelled" && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy === order.id}
                            onClick={() => move(order, FLOW[FLOW.findIndex((f) => f.status === order.status) + 1].status)}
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
      </section>
    </div>
  );
}

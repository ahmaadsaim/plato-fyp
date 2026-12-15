"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Banknote, CheckCircle2, CreditCard, Minus, Plus, Search, ShoppingBag, Trash2, UtensilsCrossed, X } from "lucide-react";
import { getPosMenuAction, placePosOrderAction } from "@/app/actions/orders";
import type { PosMenu } from "@/lib/orders/posMenu";
import type { ProductData } from "@/lib/theme/types";
import { imageUrl } from "@/lib/media/url";
import { BrandLogo } from "./brand";
import { formatMoney } from "./orderFlow";

type Line = { product: ProductData; quantity: number; note: string };

const hasPicture = (src: string) => /^(https?:|\/|data:image)/.test(src);

/** Loads the till's menu and brand once, or uses what the page already loaded. */
export function usePosMenu(slug: string, initialMenu?: PosMenu) {
  const [menu, setMenu] = useState<PosMenu | null>(initialMenu ?? null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (initialMenu) return;
    let cancelled = false;
    getPosMenuAction(slug).then((result) => {
      if (cancelled) return;
      if (result.success) setMenu(result);
      else setError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, initialMenu]);
  return { menu, error };
}

// Styles shared by the till's controls. Colours come from the store's theme.
const field =
  "min-w-0 rounded-[var(--pos-radius-btn)] border border-[color:var(--pos-line)] bg-[var(--pos-card)] px-3 py-2 text-xs text-[color:var(--pos-text)] placeholder:text-[color:var(--pos-muted)] focus:border-[color:var(--pos-btn)] focus:outline-none";
const chip = (on: boolean) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
    on ? "bg-[var(--pos-btn)] text-[color:var(--pos-on-btn)]" : "bg-[var(--pos-card)] text-[color:var(--pos-muted)] ring-1 ring-[color:var(--pos-line)] hover:text-[color:var(--pos-text)]"
  }`;
const toggle = (on: boolean) =>
  `flex items-center justify-center gap-1.5 rounded-[var(--pos-radius-btn)] py-2 text-xs font-bold cursor-pointer transition-colors ${
    on ? "bg-[var(--pos-btn)] text-[color:var(--pos-on-btn)]" : "bg-[var(--pos-soft)] text-[color:var(--pos-muted)] hover:text-[color:var(--pos-text)]"
  }`;
const primaryButton =
  "flex w-full items-center justify-center gap-2 rounded-[var(--pos-radius-btn)] bg-[var(--pos-btn)] py-3 text-sm font-extrabold text-[color:var(--pos-on-btn)] shadow-xs transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";

/**
 * The till: tap dishes to build a ticket, take cash or card, and the order goes straight to the
 * kitchen screen. It sells the same menu, at the same prices and in the same colours as the online store.
 * Fills its parent's height; put it inside a `BrandScope`.
 */
export function PosTerminal({ slug, menu, onOpenProducts }: { slug: string; menu: PosMenu; onOpenProducts?: () => void }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [orderType, setOrderType] = useState<"takeaway" | "dine_in">("takeaway");
  const [table, setTable] = useState("");
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [tendered, setTendered] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ number: number; total: number; change: number } | null>(null);
  const [ticketOpen, setTicketOpen] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.products.filter((p) => (category === "all" || p.categoryId === category) && (!q || p.name.toLowerCase().includes(q)));
  }, [menu, category, query]);

  const money = (n: number) => formatMoney(menu.symbol, n);
  const total = Math.round(lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0) * 100) / 100;
  const count = lines.reduce((sum, l) => sum + l.quantity, 0);
  const cash = Number(tendered) || 0;
  const change = payment === "cash" && cash >= total ? cash - total : 0;
  const shortCash = payment === "cash" && tendered !== "" && cash < total;

  const add = (product: ProductData) => {
    setError(null);
    setLines((current) => {
      const existing = current.find((l) => l.product.id === product.id);
      if (existing) return current.map((l) => (l === existing ? { ...l, quantity: Math.min(99, l.quantity + 1) } : l));
      return [...current, { product, quantity: 1, note: "" }];
    });
  };
  const changeQuantity = (id: string, by: number) =>
    setLines((current) => current.flatMap((l) => (l.product.id !== id ? [l] : l.quantity + by <= 0 ? [] : [{ ...l, quantity: Math.min(99, l.quantity + by) }])));
  const setLineNote = (id: string, value: string) => setLines((current) => current.map((l) => (l.product.id === id ? { ...l, note: value } : l)));

  const reset = () => {
    setLines([]);
    setTable("");
    setCustomer("");
    setNote("");
    setTendered("");
    setPayment("cash");
    setError(null);
    setDone(null);
    setTicketOpen(false);
  };

  const charge = async () => {
    if (!lines.length || busy || shortCash) return;
    setBusy(true);
    setError(null);
    const result = await placePosOrderAction(slug, {
      items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, instructions: l.note })),
      customerName: customer,
      orderType,
      table,
      note,
      paymentMethod: payment,
    });
    setBusy(false);
    if (!result.success) return setError(result.error);
    setDone({ number: result.orderNumber, total: result.total, change: payment === "cash" && cash >= result.total ? cash - result.total : 0 });
  };

  // The exact amount, then the next round notes above it, scaled to the size of the bill.
  const quickCash = [
    ...new Set([total, ...[5, 10, 20, 50, 100, 500, 1000, 5000, 10000].filter((step) => step >= total / 20).map((step) => Math.ceil(total / step) * step)]),
  ]
    .filter((n) => n > 0)
    .slice(0, 4);

  const ticket = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-[color:var(--pos-line)] px-4 py-3">
        <h3 className="text-base font-bold" style={{ fontFamily: "var(--pos-heading)" }}>
          Current order <span className="text-xs font-semibold text-[color:var(--pos-muted)]">· {count} {count === 1 ? "item" : "items"}</span>
        </h3>
        <div className="flex items-center gap-1">
          {lines.length > 0 && (
            <button type="button" onClick={reset} className="rounded-lg px-2 py-1 text-xs font-semibold text-[color:var(--pos-muted)] hover:bg-[var(--pos-soft)] hover:text-red-600 cursor-pointer">
              Clear
            </button>
          )}
          <button type="button" onClick={() => setTicketOpen(false)} aria-label="Close order" className="rounded-lg p-1 text-[color:var(--pos-muted)] hover:bg-[var(--pos-soft)] lg:hidden cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 border-b border-[color:var(--pos-line)] p-3">
        {(["takeaway", "dine_in"] as const).map((type) => (
          <button key={type} type="button" onClick={() => setOrderType(type)} aria-pressed={orderType === type} className={toggle(orderType === type)}>
            {type === "takeaway" ? <ShoppingBag className="h-3.5 w-3.5" /> : <UtensilsCrossed className="h-3.5 w-3.5" />}
            {type === "takeaway" ? "Takeaway" : "Dine-in"}
          </button>
        ))}
        <div className="col-span-2 mt-2 grid grid-cols-[1fr_auto] gap-2">
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name (optional)" className={field} />
          {orderType === "dine_in" && (
            <input value={table} onChange={(e) => setTable(e.target.value)} placeholder="Table" aria-label="Table number" className={`${field} w-20`} />
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
            <ShoppingBag className="h-8 w-8 text-[color:var(--pos-line)]" />
            <p className="mt-2 text-xs text-[color:var(--pos-muted)]">Tap a dish to add it to the order.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[color:var(--pos-line)]">
            {lines.map((line) => (
              <li key={line.product.id} className="px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{line.product.name}</span>
                    <span className="block text-[11px] text-[color:var(--pos-muted)]">{money(line.product.price)} each</span>
                  </span>
                  <span className="flex items-center rounded-full bg-[var(--pos-soft)]">
                    <button type="button" onClick={() => changeQuantity(line.product.id, -1)} aria-label={`One less ${line.product.name}`} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--pos-soft)] cursor-pointer">
                      {line.quantity === 1 ? <Trash2 className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{line.quantity}</span>
                    <button type="button" onClick={() => changeQuantity(line.product.id, 1)} aria-label={`One more ${line.product.name}`} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--pos-soft)] cursor-pointer">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  <span className="w-20 shrink-0 text-right text-sm font-extrabold">{money(line.product.price * line.quantity)}</span>
                </div>
                <input
                  value={line.note}
                  onChange={(e) => setLineNote(line.product.id, e.target.value)}
                  placeholder="Note for the kitchen"
                  className="mt-1.5 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-[11px] text-[color:var(--pos-text)] placeholder:text-[color:var(--pos-muted)] hover:border-[color:var(--pos-line)] focus:border-[color:var(--pos-btn)] focus:outline-none"
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-[color:var(--pos-line)] bg-[var(--pos-soft)] p-3">
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Order note (optional)" className={`${field} w-full`} />
        <div className="grid grid-cols-2 gap-1">
          {(["cash", "card"] as const).map((method) => (
            <button key={method} type="button" onClick={() => setPayment(method)} aria-pressed={payment === method} className={toggle(payment === method)}>
              {method === "cash" ? <Banknote className="h-3.5 w-3.5" /> : <CreditCard className="h-3.5 w-3.5" />}
              {method === "cash" ? "Cash" : "Card"}
            </button>
          ))}
        </div>
        {payment === "cash" && total > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label htmlFor="pos-tendered" className="shrink-0 text-xs font-semibold text-[color:var(--pos-muted)]">Cash received</label>
              <input
                id="pos-tendered"
                inputMode="decimal"
                value={tendered}
                onChange={(e) => setTendered(e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder={String(total)}
                className={`${field} flex-1 py-1.5 text-right text-sm font-bold ${shortCash ? "!border-red-400" : ""}`}
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {quickCash.map((amount) => (
                <button key={amount} type="button" onClick={() => setTendered(String(amount))} className={chip(cash === amount)}>
                  {money(amount)}
                </button>
              ))}
            </div>
            {change > 0 && <p className="text-xs font-bold">Change: {money(change)}</p>}
          </div>
        )}
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-[color:var(--pos-muted)]">Total</span>
          <span className="text-2xl font-extrabold tracking-tight" style={{ fontFamily: "var(--pos-heading)" }}>{money(total)}</span>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <button type="button" onClick={charge} disabled={!lines.length || busy || shortCash || menu.isSample} className={primaryButton}>
          <CheckCircle2 className="h-4 w-4" />
          {busy ? "Saving..." : `Charge ${money(total)}`}
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-full min-h-0 gap-3">
      {/* Menu */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        {menu.isSample && (
          <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            These are sample dishes. Save your menu in Products to sell from the POS; the online store uses the same menu.
            {onOpenProducts && (
              <button type="button" onClick={onOpenProducts} className="ml-1 font-bold underline cursor-pointer">Open Products</button>
            )}
          </p>
        )}
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
          <label className="relative shrink-0 xl:w-56">
            <span className="sr-only">Find a dish</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--pos-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a dish" className={`${field} w-full !rounded-full pl-8`} />
          </label>
          <div className="flex gap-1.5 overflow-x-auto pb-1 xl:pb-0" role="tablist" aria-label="Categories">
            {[{ id: "all", name: "All" }, ...menu.categories].map((c) => (
              <button key={c.id} type="button" role="tab" aria-selected={category === c.id} onClick={() => setCategory(c.id)} className={chip(category === c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pb-20 lg:pb-0">
          {visible.length === 0 ? (
            <p className="py-16 text-center text-xs text-[color:var(--pos-muted)]">No dishes here.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((product) => {
                const soldOut = product.available === false;
                const inTicket = lines.find((l) => l.product.id === product.id)?.quantity;
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      data-texture-disabled
                      disabled={soldOut}
                      onClick={() => add(product)}
                      className="group relative flex h-full w-full flex-col overflow-hidden rounded-[var(--pos-radius)] border border-[color:var(--pos-line)] bg-[var(--pos-card)] text-left text-[color:var(--pos-text)] transition hover:border-[color:var(--pos-btn)] hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      <span className="relative block aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--pos-soft)]">
                        {hasPicture(product.image) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={imageUrl(product.image, 320)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-[color:var(--pos-muted)]">{product.image || product.name.charAt(0)}</span>
                        )}
                        {inTicket && (
                          <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--pos-btn)] px-1.5 text-xs font-extrabold text-[color:var(--pos-on-btn)] shadow">{inTicket}</span>
                        )}
                        {soldOut && <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[10px] font-bold uppercase text-white">Sold out</span>}
                      </span>
                      <span className="flex flex-1 flex-col justify-between gap-1 p-2.5">
                        <span className="line-clamp-2 text-xs font-bold leading-snug">{product.name}</span>
                        <span className="flex items-baseline gap-1.5">
                          <span className="text-sm font-extrabold text-[color:var(--pos-primary)]">{money(product.price)}</span>
                          {product.originalPrice && <span className="text-[10px] text-[color:var(--pos-muted)] line-through">{money(product.originalPrice)}</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Ticket: a side panel on wide screens, a sheet on narrow ones */}
      <aside className="hidden w-80 shrink-0 overflow-hidden rounded-[var(--pos-radius)] border border-[color:var(--pos-line)] bg-[var(--pos-card)] lg:block xl:w-96">{ticket}</aside>
      {ticketOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 lg:hidden" onClick={() => setTicketOpen(false)}>
          <aside className="h-full w-full max-w-sm bg-[var(--pos-card)] shadow-2xl" onClick={(e) => e.stopPropagation()}>{ticket}</aside>
        </div>
      )}
      <button
        type="button"
        data-texture-disabled
        onClick={() => setTicketOpen(true)}
        className="absolute inset-x-0 bottom-0 flex items-center justify-between rounded-[var(--pos-radius-btn)] bg-[var(--pos-btn)] px-5 py-3.5 text-sm font-bold text-[color:var(--pos-on-btn)] shadow-lg lg:hidden cursor-pointer"
      >
        <span>View order · {count} {count === 1 ? "item" : "items"}</span>
        <span>{money(total)}</span>
      </button>

      {done && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" aria-label="Order saved" className="w-full max-w-sm space-y-4 rounded-[var(--pos-radius)] bg-[var(--pos-card)] p-6 text-center shadow-2xl">
            <BrandLogo brand={menu.brand} className="mx-auto h-12 w-12 text-xl" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--pos-muted)]">Sent to the kitchen</p>
              <p className="text-3xl font-extrabold tracking-tight" style={{ fontFamily: "var(--pos-heading)" }}>Order #{done.number}</p>
            </div>
            <div className="space-y-1 rounded-xl bg-[var(--pos-soft)] p-3 text-sm">
              <p className="flex justify-between"><span className="text-[color:var(--pos-muted)]">Total paid</span><b>{money(done.total)}</b></p>
              {done.change > 0 && <p className="flex justify-between"><span className="text-[color:var(--pos-muted)]">Change to give</span><b className="text-[color:var(--pos-primary)]">{money(done.change)}</b></p>}
            </div>
            <button type="button" autoFocus onClick={reset} className={primaryButton}>
              New order
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

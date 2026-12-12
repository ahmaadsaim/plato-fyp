"use client";

/**
 * The product page and the checkout page of every design.
 * Each design is a "kit": the shapes, type and colours its pages are built from.
 * The structure (what is on the page) is shared so every design stays complete.
 */
import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, Minus, Plus, Phone } from "lucide-react";
import { getTrackAction } from "@/app/actions/orders";
import type { TrackedOrder } from "@/lib/orders/track";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import { useCheckout } from "@/storefront/checkout/useCheckout";
import { useStoreSafe } from "@/storefront/context/StoreContext";
import { usePage, useStoreHref } from "@/storefront/PageContext";
import { bodyFont, c, headingFont, Photo } from "./shared";

type Css = React.CSSProperties;
type Piece = { className: string; style: Css };

export interface Kit {
  /** "split": picture beside the details. "editorial": one centred column. */
  layout: "split" | "editorial";
  page: Css;
  wrap: string;
  h1: Piece;
  h2: Piece;
  eyebrow: Piece;
  card: Piece;
  media: Piece;
  button: Piece;
  ghost: Piece;
  input: Piece;
  /** A choice that can be switched on (add-ons, payment). */
  option: (on: boolean) => Piece;
  price: Css;
  tag: Piece;
  rule?: Css;
}

const stripes = `repeating-linear-gradient(90deg, ${c.primary} 0 22px, transparent 22px 44px)`;

export const kits: Record<string, Kit> = {
  classic: {
    layout: "split",
    page: { background: c.bg, color: c.text, fontFamily: bodyFont },
    wrap: "mx-auto w-full max-w-6xl px-4 py-10 sm:px-8",
    h1: { className: "text-4xl sm:text-5xl font-bold tracking-tight", style: { fontFamily: headingFont } },
    h2: { className: "text-lg font-bold", style: { fontFamily: headingFont } },
    eyebrow: { className: "text-xs font-semibold uppercase tracking-wider", style: { color: c.primary } },
    card: { className: "rounded-2xl border p-5 sm:p-6", style: { background: c.card, borderColor: c.border } },
    media: { className: "rounded-3xl border", style: { borderColor: c.border } },
    button: { className: "rounded-xl font-bold", style: { background: c.button, color: c.onButton } },
    ghost: { className: "rounded-xl border font-semibold", style: { borderColor: c.border } },
    input: { className: "rounded-xl border", style: { background: c.surface, borderColor: c.border, color: c.text } },
    option: (on) => ({
      className: "rounded-xl border",
      style: { background: on ? c.surface : c.card, borderColor: on ? c.primary : c.border },
    }),
    price: { color: c.primary, fontWeight: 700 },
    tag: { className: "rounded-full px-2.5 py-0.5 text-[11px] font-semibold", style: { background: c.surface } },
  },

  crunch: {
    layout: "split",
    page: { background: c.bg, color: c.text, fontFamily: bodyFont },
    wrap: "mx-auto w-full max-w-6xl px-4 py-10 sm:px-8",
    h1: { className: "text-5xl sm:text-6xl leading-[0.95]", style: { fontFamily: headingFont, textTransform: "uppercase", fontWeight: 700 } },
    h2: { className: "text-2xl", style: { fontFamily: headingFont, textTransform: "uppercase" } },
    eyebrow: { className: "text-sm font-semibold uppercase tracking-wide", style: { color: c.primary, fontFamily: headingFont } },
    card: { className: "rounded-2xl border-2 p-5 sm:p-6", style: { background: c.card, borderColor: c.border } },
    media: { className: "rounded-3xl border-[10px]", style: { borderColor: c.primary } },
    button: { className: "rounded-full text-xl uppercase", style: { fontFamily: headingFont, background: c.button, color: c.onButton } },
    ghost: { className: "rounded-full border-2 text-lg uppercase", style: { fontFamily: headingFont, borderColor: c.text } },
    input: { className: "rounded-xl border-2", style: { background: c.surface, borderColor: c.border, color: c.text } },
    option: (on) => ({
      className: "rounded-xl border-2",
      style: { background: on ? c.surface : c.card, borderColor: on ? c.primary : c.border },
    }),
    price: { color: c.primary, fontFamily: headingFont },
    tag: { className: "px-2.5 py-0.5 text-xs uppercase", style: { background: c.primary, color: c.onButton, fontFamily: headingFont } },
    rule: { height: 12, background: stripes },
  },

  maison: {
    layout: "editorial",
    page: { background: c.bg, color: c.text, fontFamily: bodyFont },
    wrap: "mx-auto w-full max-w-4xl px-6 py-14",
    h1: { className: "text-5xl sm:text-6xl leading-[1.05] text-center", style: { fontFamily: headingFont, fontWeight: 400 } },
    h2: { className: "text-2xl", style: { fontFamily: headingFont, fontWeight: 400 } },
    eyebrow: { className: "text-[11px] uppercase tracking-[0.32em] text-center", style: { color: c.primary } },
    card: { className: "border p-6 sm:p-8", style: { background: c.card, borderColor: c.border } },
    media: { className: "border", style: { borderColor: c.border } },
    button: { className: "border text-[11px] uppercase tracking-[0.28em]", style: { background: c.text, color: c.bg, borderColor: c.text } },
    ghost: { className: "border text-[11px] uppercase tracking-[0.28em]", style: { borderColor: c.text } },
    input: { className: "border-b bg-transparent", style: { borderColor: c.border, color: c.text } },
    option: (on) => ({
      className: "border-b",
      style: { borderColor: on ? c.primary : c.border, color: on ? c.primary : c.text },
    }),
    price: { fontFamily: headingFont, color: c.primary, fontWeight: 400 },
    tag: { className: "text-[10px] uppercase tracking-[0.25em]", style: { color: c.primary } },
    rule: { height: 1, background: c.border },
  },

  street: {
    layout: "split",
    page: { background: c.bg, color: c.text, fontFamily: bodyFont },
    wrap: "mx-auto w-full max-w-6xl px-4 py-10 sm:px-8",
    h1: { className: "text-5xl sm:text-6xl leading-[0.95]", style: { fontFamily: headingFont, textTransform: "uppercase" } },
    h2: { className: "text-2xl", style: { fontFamily: headingFont, textTransform: "uppercase" } },
    eyebrow: { className: "inline-block px-2 py-0.5 text-xs uppercase", style: { fontFamily: headingFont, background: c.accent, border: `2px solid ${c.text}` } },
    card: { className: "rounded-2xl p-5 sm:p-6", style: { background: c.card, border: `3px solid ${c.text}`, boxShadow: `6px 6px 0 ${c.text}` } },
    media: { className: "rounded-2xl", style: { border: `3px solid ${c.text}`, boxShadow: `8px 8px 0 ${c.text}` } },
    button: { className: "rounded-xl text-lg uppercase", style: { fontFamily: headingFont, background: c.button, color: c.onButton, border: `3px solid ${c.text}`, boxShadow: `4px 4px 0 ${c.text}` } },
    ghost: { className: "rounded-xl text-sm uppercase", style: { fontFamily: headingFont, background: c.card, border: `3px solid ${c.text}`, boxShadow: `3px 3px 0 ${c.text}` } },
    input: { className: "rounded-lg font-medium", style: { background: c.surface, border: `3px solid ${c.text}`, color: c.text } },
    option: (on) => ({
      className: "rounded-lg",
      style: { background: on ? c.accent : c.card, border: `3px solid ${c.text}`, boxShadow: on ? `3px 3px 0 ${c.text}` : "none" },
    }),
    price: { fontFamily: headingFont },
    tag: { className: "rounded px-2 py-0.5 text-[11px] font-bold uppercase", style: { background: c.accent, border: `2px solid ${c.text}` } },
  },

  bloom: {
    layout: "split",
    page: { background: c.bg, color: c.text, fontFamily: bodyFont },
    wrap: "mx-auto w-full max-w-6xl px-4 py-10 sm:px-8",
    h1: { className: "text-4xl sm:text-5xl leading-[1.1]", style: { fontFamily: headingFont, fontWeight: 600 } },
    h2: { className: "text-xl", style: { fontFamily: headingFont, fontWeight: 600 } },
    eyebrow: { className: "text-sm font-semibold", style: { color: c.primary } },
    card: { className: "rounded-[2rem] p-6 sm:p-7 shadow-sm", style: { background: c.card, border: `1px solid ${c.border}` } },
    media: { className: "rounded-t-full rounded-b-[2rem]", style: { background: c.surface } },
    button: { className: "rounded-full font-semibold shadow-md", style: { background: c.button, color: c.onButton } },
    ghost: { className: "rounded-full font-semibold", style: { background: c.surface } },
    input: { className: "rounded-2xl border", style: { background: c.bg, borderColor: c.border, color: c.text } },
    option: (on) => ({
      className: "rounded-2xl border",
      style: { background: on ? c.surface : c.card, borderColor: on ? c.primary : c.border },
    }),
    price: { fontFamily: headingFont, color: c.primary, fontWeight: 600 },
    tag: { className: "rounded-full px-3 py-1 text-xs font-medium", style: { background: c.accent, color: "#2b1a10" } },
  },
};

type Props = SectionComponentProps<Record<string, string>>;

function BackLink({ label, field }: { label: string; field?: string }) {
  const href = useStoreHref();
  return (
    <a href={`${href("/")}#menu-section`} className="inline-flex items-center gap-2 text-sm font-semibold opacity-80 hover:opacity-100" style={{ color: c.text }}>
      <ArrowLeft className="h-4 w-4" />
      {field ? <T field={field}>{label}</T> : label}
    </a>
  );
}

function Related({ kit, current, products, settings, currency }: { kit: Kit; current: ProductData; products: ProductData[]; settings: Record<string, string>; currency: string }) {
  const href = useStoreHref();
  const store = useStoreSafe();
  const more = products.filter((p) => p.id !== current.id && p.available !== false);
  const same = more.filter((p) => p.categoryId === current.categoryId);
  const shown = [...same, ...more.filter((p) => !same.includes(p))].slice(0, 4);
  if (!shown.length) return null;
  const money = (n: number) => (store ? store.formatPrice(n) : `${currency}${n}`);

  return (
    <div className="mt-16">
      <h2 className={`mb-5 ${kit.h2.className} ${kit.layout === "editorial" ? "text-center" : ""}`} style={kit.h2.style}>
        <T field="relatedTitle">{settings.relatedTitle ?? "More from the menu"}</T>
      </h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {shown.map((product) => (
          <a key={product.id} href={href(`/product/${product.id}`)} className={`block overflow-hidden ${kit.card.className} !p-0`} style={kit.card.style}>
            <span className="relative block aspect-[4/3]"><Photo src={product.image} alt={product.name} sizes="(max-width: 768px) 50vw, 25vw" /></span>
            <span className="block p-3">
              <span className="block text-sm font-semibold leading-tight" style={{ fontFamily: headingFont }}>{product.name}</span>
              <span className="mt-1 block text-sm" style={kit.price}>{money(product.price)}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

export function makeProductDetail(kit: Kit) {
  return function ProductDetail({ settings = {}, products, restaurant }: Props) {
    const { productId } = usePage();
    const store = useStoreSafe();
    const product = products.find((p) => p.id === productId);
    const [quantity, setQuantity] = useState(1);
    const [addOnsPicked, setAddOnsPicked] = useState<string[]>([]);
    const [meal, setMeal] = useState("");
    const [notes, setNotes] = useState("");
    const [added, setAdded] = useState(false);

    const wrap = `${kit.wrap}`;
    if (!product) {
      return (
        <section style={kit.page}>
          <div className={wrap}>
            <BackLink label={settings.backLabel ?? "Back to the menu"} field="backLabel" />
            <p className="mt-10 text-lg" style={{ fontFamily: headingFont }}>We could not find that dish.</p>
          </div>
        </section>
      );
    }

    const full = store?.config.products.find((p) => String(p.id) === product.id);
    const addOns = full?.addOns ?? store?.config.globalAddOns ?? [];
    const meals = full?.mealOptions ?? store?.config.globalMealOptions ?? [];
    const money = (n: number) => (store ? store.formatPrice(n) : `${restaurant.currency}${n}`);
    const soldOut = product.available === false;

    const unit =
      product.price +
      addOnsPicked.reduce((sum, name) => sum + (addOns.find((a) => a.name === name)?.price ?? 0), 0) +
      (meals.find((m) => m.name === meal)?.price ?? 0);

    const add = () => {
      if (!store || soldOut) return;
      store.addToCart({
        productId: product.id,
        name: product.name,
        description: product.description,
        image: product.image,
        price: product.price,
        quantity,
        selectedAddOns: addOnsPicked,
        selectedMeal: meal,
        instructions: notes,
        totalPrice: unit * quantity,
      });
      store.setCartOpen(true);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    };

    const editorial = kit.layout === "editorial";
    const row = "flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm";

    return (
      <section style={kit.page}>
        {kit.rule && <div aria-hidden="true" style={kit.rule} />}
        <div className={wrap}>
          <BackLink label={settings.backLabel ?? "Back to the menu"} field="backLabel" />

          <div className={editorial ? "mt-10" : "mt-8 grid items-start gap-10 lg:grid-cols-2"}>
            <div className={`relative overflow-hidden ${editorial ? "aspect-[16/9] w-full" : "aspect-square"} ${kit.media.className}`} style={kit.media.style}>
              <Photo eager src={product.image} alt={product.name} sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>

            <div className={editorial ? "mt-10" : ""}>
              {product.categoryName && <p className={kit.eyebrow.className} style={kit.eyebrow.style}>{product.categoryName}</p>}
              <h1 className={`mt-3 ${kit.h1.className}`} style={kit.h1.style}>{product.name}</h1>

              <p className={`mt-4 text-3xl ${editorial ? "text-center" : ""}`} style={kit.price}>
                {money(product.price)}
                {product.originalPrice !== undefined && <s className="ml-2 text-base opacity-50">{money(product.originalPrice)}</s>}
              </p>
              {kit.rule && editorial && <div className="my-6" style={kit.rule} />}

              <p className={`mt-5 text-base leading-relaxed ${editorial ? "text-center italic" : ""}`} style={{ color: c.muted }}>{product.description}</p>

              {(product.badge || product.dietary?.length) && (
                <div className={`mt-4 flex flex-wrap gap-2 ${editorial ? "justify-center" : ""}`}>
                  {product.badge && <span className={kit.tag.className} style={kit.tag.style}>{product.badge}</span>}
                  {product.dietary?.map((d) => <span key={d} className={kit.tag.className} style={kit.tag.style}>{d}</span>)}
                </div>
              )}

              {(addOns.length > 0 || meals.length > 0) && (
                <div className="mt-8">
                  <h2 className={`mb-3 ${kit.h2.className} ${editorial ? "text-center" : ""}`} style={kit.h2.style}>
                    <T field="optionsTitle">{settings.optionsTitle ?? "Make it yours"}</T>
                  </h2>
                  <div className="space-y-2">
                    {addOns.map((addOn) => {
                      const on = addOnsPicked.includes(addOn.name);
                      const piece = kit.option(on);
                      return (
                        <label key={addOn.name} className={`${row} ${piece.className}`} style={piece.style}>
                          <span className="flex items-center gap-3">
                            <input type="checkbox" checked={on} style={{ accentColor: c.primary }} onChange={() => setAddOnsPicked(on ? addOnsPicked.filter((n) => n !== addOn.name) : [...addOnsPicked, addOn.name])} />
                            {addOn.name}
                          </span>
                          <span className="font-semibold">+{money(addOn.price)}</span>
                        </label>
                      );
                    })}
                    {meals.map((option) => {
                      const on = meal === option.name;
                      const piece = kit.option(on);
                      return (
                        <label key={option.name} className={`${row} ${piece.className}`} style={piece.style}>
                          <span className="flex items-center gap-3">
                            <input type="radio" name="meal" checked={on} style={{ accentColor: c.primary }} onChange={() => setMeal(option.name)} onClick={() => on && setMeal("")} />
                            <span>{option.name}{option.description && <small className="block opacity-60">{option.description}</small>}</span>
                          </span>
                          <span className="font-semibold">+{money(option.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {store?.config.metadata?.features?.enableOrderNotes !== false && (
                <div className="mt-6">
                  <label className="mb-2 block text-sm font-semibold" htmlFor="dish-notes">
                    <T field="notesLabel">{settings.notesLabel ?? "Special instructions"}</T>
                  </label>
                  <textarea id="dish-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="No onions, extra spicy, sauce on the side" className={`w-full resize-none px-4 py-3 text-sm focus:outline-none ${kit.input.className}`} style={kit.input.style} />
                </div>
              )}

              <div className={`mt-8 flex flex-wrap items-stretch gap-3 ${editorial ? "justify-center" : ""}`}>
                <div className={`flex items-center gap-1 px-1 ${kit.ghost.className}`} style={kit.ghost.style}>
                  <button type="button" data-texture-disabled aria-label="One less" onClick={() => setQuantity(Math.max(1, quantity - 1))} className="flex h-11 w-10 cursor-pointer items-center justify-center"><Minus className="h-4 w-4" /></button>
                  <span className="w-8 text-center text-base font-bold">{quantity}</span>
                  <button type="button" data-texture-disabled aria-label="One more" onClick={() => setQuantity(quantity + 1)} className="flex h-11 w-10 cursor-pointer items-center justify-center"><Plus className="h-4 w-4" /></button>
                </div>
                <button type="button" data-texture-disabled onClick={add} disabled={soldOut} className={`flex min-h-12 min-w-56 flex-1 cursor-pointer items-center justify-center gap-2 px-6 py-3 disabled:cursor-not-allowed disabled:opacity-50 ${kit.button.className}`} style={kit.button.style}>
                  {soldOut ? "Sold out" : added ? <><Check className="h-4 w-4" /> Added</> : <><T field="addButton">{settings.addButton ?? "Add to order"}</T> · {money(unit * quantity)}</>}
                </button>
              </div>
            </div>
          </div>

          <Related kit={kit} current={product} products={products} settings={settings} currency={restaurant.currency} />
        </div>
      </section>
    );
  };
}

export function makeCheckout(kit: Kit) {
  return function CheckoutPage({ settings = {} }: Props) {
    const checkout = useCheckout();
    const { cartItems, formatPrice, formData, handleInputChange, paymentMethod, setPaymentMethod, hasWhatsapp, isSubmitting } = checkout;
    const editorial = kit.layout === "editorial";
    const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide opacity-70";
    const field = `w-full px-4 py-3 text-sm focus:outline-none ${kit.input.className}`;

    if (checkout.orderPlaced) {
      return (
        <section style={kit.page}>
          <div className={`${kit.wrap} max-w-xl text-center`}>
            <div className={kit.card.className} style={kit.card.style}>
              <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full" style={{ background: c.primary, color: c.onButton }}><Check className="h-8 w-8" /></span>
              <h1 className={kit.h1.className.replace(/text-5xl|sm:text-6xl|sm:text-5xl|text-4xl/g, "text-4xl")} style={kit.h1.style}>
                <T field="successTitle">{settings.successTitle ?? "Order confirmed"}</T>
              </h1>
              <p className="mt-3" style={{ color: c.muted }}>
                <T field="successText">{settings.successText ?? "Thank you. We are preparing your food and it will be with you shortly."}</T>
              </p>
              <dl className="mt-6 space-y-1 text-sm">
                {checkout.orderNumber !== null && (
                  <div className="flex justify-between"><dt className="opacity-60">Order number</dt><dd className="font-semibold">#{checkout.orderNumber}</dd></div>
                )}
                <div className="flex justify-between"><dt className="opacity-60">Deliver to</dt><dd className="font-semibold">{formData.address}, {formData.city}</dd></div>
                <div className="flex justify-between"><dt className="opacity-60">Payment</dt><dd className="font-semibold uppercase">{paymentMethod}</dd></div>
                <div className="flex justify-between"><dt className="opacity-60">Total</dt><dd className="font-semibold">{formatPrice(checkout.placedTotal)}</dd></div>
              </dl>
              <a href={checkout.homeHref} className={`mt-7 inline-flex w-full items-center justify-center px-6 py-3 ${kit.button.className}`} style={kit.button.style}>Back to the menu</a>
            </div>
          </div>
        </section>
      );
    }

    return (
      <section style={kit.page}>
        {kit.rule && <div aria-hidden="true" style={kit.rule} />}
        <div className={editorial ? kit.wrap.replace("max-w-4xl", "max-w-5xl") : kit.wrap}>
          <BackLink label="Back to the menu" />
          <h1 className={`mt-6 ${kit.h1.className}`} style={kit.h1.style}><T field="title">{settings.title ?? "Checkout"}</T></h1>
          <p className={`mt-2 ${editorial ? "text-center italic" : ""}`} style={{ color: c.muted }}>
            <T field="subtitle">{settings.subtitle ?? "Tell us where to bring it and how you would like to pay."}</T>
          </p>

          {cartItems.length === 0 ? (
            <div className={`mx-auto mt-10 max-w-lg text-center ${kit.card.className}`} style={kit.card.style}>
              <p className="text-xl" style={kit.h2.style}><T field="emptyTitle">{settings.emptyTitle ?? "Your basket is empty"}</T></p>
              <p className="mt-2 text-sm" style={{ color: c.muted }}>Add a few dishes first, then come back to check out.</p>
              <a href={`${checkout.homeHref}#menu-section`} className={`mt-6 inline-flex px-6 py-3 ${kit.button.className}`} style={kit.button.style}>See the menu</a>
            </div>
          ) : (
            <form onSubmit={checkout.handlePlaceOrder} className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
              <div className="space-y-6">
                <div className={kit.card.className} style={kit.card.style}>
                  <h2 className={`mb-4 ${kit.h2.className}`} style={kit.h2.style}><T field="contactTitle">{settings.contactTitle ?? "Your details"}</T></h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><label className={label} htmlFor="co-name">Full name</label><input id="co-name" name="name" required value={formData.name} onChange={handleInputChange} placeholder="Your name" className={field} style={kit.input.style} /></div>
                    <div><label className={label} htmlFor="co-phone">Phone</label><input id="co-phone" name="phone" type="tel" required value={formData.phone} onChange={handleInputChange} placeholder="+1 555 0192" className={field} style={kit.input.style} /></div>
                    <div className="sm:col-span-2"><label className={label} htmlFor="co-email">Email</label><input id="co-email" name="email" type="email" required value={formData.email} onChange={handleInputChange} placeholder="We send your receipt and tracking link here" className={field} style={kit.input.style} /></div>
                  </div>
                </div>

                <div className={kit.card.className} style={kit.card.style}>
                  <h2 className={`mb-4 ${kit.h2.className}`} style={kit.h2.style}><T field="deliveryTitle">{settings.deliveryTitle ?? "Delivery address"}</T></h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2"><label className={label} htmlFor="co-address">Street and flat</label><input id="co-address" name="address" required value={formData.address} onChange={handleInputChange} placeholder="123 Delicious Lane, Apt 4B" className={field} style={kit.input.style} /></div>
                    <div><label className={label} htmlFor="co-city">City</label><input id="co-city" name="city" required value={formData.city} onChange={handleInputChange} placeholder="City" className={field} style={kit.input.style} /></div>
                    <div className="sm:col-span-3"><label className={label} htmlFor="co-notes">Notes for the rider</label><textarea id="co-notes" name="instructions" rows={2} value={formData.instructions} onChange={handleInputChange} placeholder="Ring twice, leave at reception" className={`${field} resize-none`} style={kit.input.style} /></div>
                  </div>
                </div>

                <div className={kit.card.className} style={kit.card.style}>
                  <h2 className={`mb-4 ${kit.h2.className}`} style={kit.h2.style}><T field="paymentTitle">{settings.paymentTitle ?? "Payment"}</T></h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {([["cod", "Cash on delivery", "Pay when it arrives"], ...(hasWhatsapp ? [["whatsapp", "WhatsApp", "Send the order in a chat"]] : [])] as [typeof paymentMethod, string, string][]).map(([id, name, hint]) => {
                      const piece = kit.option(paymentMethod === id);
                      return (
                        <button key={id} type="button" data-texture-disabled onClick={() => setPaymentMethod(id)} aria-pressed={paymentMethod === id} className={`cursor-pointer px-4 py-3 text-left ${piece.className}`} style={piece.style}>
                          <span className="flex items-center justify-between text-sm font-bold">{name}{paymentMethod === id && <Check className="h-4 w-4" />}</span>
                          <span className="mt-0.5 block text-xs opacity-70">{hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <aside className={`lg:sticky lg:top-24 ${kit.card.className}`} style={kit.card.style}>
                <h2 className={`mb-4 ${kit.h2.className}`} style={kit.h2.style}>
                  <T field="summaryTitle">{settings.summaryTitle ?? "Your order"}</T> ({checkout.itemCount})
                </h2>
                <ul className="max-h-64 space-y-3 overflow-y-auto pr-1">
                  {cartItems.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                      <span><b>{item.quantity}×</b> {item.name}{item.selectedAddOns?.length ? <small className="block opacity-60">+ {item.selectedAddOns.join(", ")}</small> : null}</span>
                      <span className="shrink-0 font-semibold">{formatPrice(item.totalPrice || item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 space-y-2 border-t pt-4 text-sm" style={{ borderColor: c.border }}>
                  <p className="flex justify-between opacity-80"><span>Subtotal</span><span>{formatPrice(checkout.cartSubtotal)}</span></p>
                  <p className="flex justify-between opacity-80"><span>Delivery</span><span>{checkout.deliveryFee === 0 ? "Free" : formatPrice(checkout.deliveryFee)}</span></p>
                  <p className="flex justify-between text-lg font-bold"><span>Total</span><span style={kit.price}>{formatPrice(checkout.cartTotal)}</span></p>
                </div>
                {checkout.error && <p role="alert" className="mt-4 rounded-lg px-3 py-2 text-sm font-medium" style={{ background: "#FEE2E2", color: "#991B1B" }}>{checkout.error}</p>}
                <button type="submit" data-texture-disabled disabled={isSubmitting} className={`mt-5 w-full cursor-pointer px-6 py-3.5 disabled:opacity-50 ${kit.button.className}`} style={kit.button.style}>
                  {isSubmitting ? "Placing order..." : <><T field="placeButton">{settings.placeButton ?? "Place order"}</T> · {formatPrice(checkout.cartTotal)}</>}
                </button>
              </aside>
            </form>
          )}
        </div>
      </section>
    );
  };
}


const STEPS: [TrackedOrder["status"], string, string][] = [
  ["pending", "Order placed", "We sent it to the restaurant"],
  ["confirmed", "Accepted", "The restaurant said yes"],
  ["preparing", "Being made", "The kitchen is cooking"],
  ["ready", "Ready", "Packed and waiting for the rider"],
  ["out_for_delivery", "On the way", "Your rider is heading to you"],
  ["completed", "Delivered", "Enjoy your meal"],
];

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** The customer's page for one order: the slip, and the stages that light up live. */
export function makeTrack(kit: Kit) {
  return function TrackPage({ settings = {} }: Props) {
    const { track } = usePage();
    const href = useStoreHref();
    const [order, setOrder] = useState<TrackedOrder | undefined>(track);
    const token = track?.token;

    const refresh = useCallback(() => {
      if (token) getTrackAction(token).then((result) => result.success && setOrder(result.order));
    }, [token]);

    useEffect(() => {
      if (!token) return;
      // The server says "changed" the moment the restaurant moves the order along.
      const live = new EventSource(`/api/orders/live?token=${token}`);
      live.onmessage = (event) => event.data === "changed" && refresh();
      live.onopen = refresh;
      const timer = setInterval(refresh, 60000);
      return () => {
        live.close();
        clearInterval(timer);
      };
    }, [token, refresh]);

    if (!order) return null;
    const money = (n: number) => `${order.store.symbol} ${n.toLocaleString("en", { maximumFractionDigits: 2 })}`;
    const cancelled = order.status === "cancelled";
    const current = STEPS.findIndex(([status]) => status === order.status);
    const reached = (status: string) => order.history.find((h) => h.status === status)?.at ?? (status === "pending" ? order.createdAt : null);
    const done = order.status === "completed";
    const editorial = kit.layout === "editorial";

    return (
      <section style={kit.page}>
        {kit.rule && <div aria-hidden="true" style={kit.rule} />}
        <div className={`${kit.wrap} max-w-5xl`}>
          <p className={kit.eyebrow.className} style={kit.eyebrow.style}>Order #{order.number}</p>
          <h1 className={`mt-3 ${kit.h1.className}`} style={kit.h1.style}>
            {cancelled ? "Order cancelled" : done ? <T field="trackDone">{settings.trackDone ?? "Delivered. Enjoy!"}</T> : <T field="trackTitle">{settings.trackTitle ?? "Following your order"}</T>}
          </h1>
          <p className={`mt-2 ${editorial ? "text-center italic" : ""}`} style={{ color: c.muted }} aria-live="polite">
            {cancelled ? "The restaurant could not make this order." : done ? `Thank you, ${order.customerName.split(" ")[0]}.` : order.etaMin ? `Usually ${order.etaMin}-${order.etaMax ?? order.etaMin} minutes. This page updates by itself.` : "This page updates by itself, no need to refresh."}
          </p>

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
            <div className={kit.card.className} style={kit.card.style}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className={kit.h2.className} style={kit.h2.style}>Status</h2>
                {!cancelled && !done && (
                  <span className={`inline-flex items-center gap-2 ${kit.tag.className}`} style={kit.tag.style}>
                    <span className="h-2 w-2 animate-pulse rounded-full" style={{ background: c.primary }} /> Live
                  </span>
                )}
              </div>
              {cancelled ? (
                <p className="text-sm" style={{ color: c.muted }}>If you paid, please contact the restaurant about a refund.</p>
              ) : (
                <ol>
                  {STEPS.map(([status, name, hint], index) => {
                    const state = index < current || done ? "done" : index === current ? "now" : "next";
                    const at = reached(status);
                    return (
                      <li key={status} className="relative flex gap-4 pb-6 last:pb-0">
                        {index < STEPS.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5" style={{ background: state === "done" ? c.primary : c.border }} />}
                        <span
                          className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${state === "now" ? "animate-pulse" : ""}`}
                          style={state === "next" ? { background: c.surface, color: c.muted, border: `2px solid ${c.border}` } : { background: c.primary, color: c.onButton }}
                        >
                          {state === "done" ? <Check className="h-4 w-4" /> : index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <b style={{ opacity: state === "next" ? 0.5 : 1 }}>{name}</b>
                            {at && state !== "next" && <small className="opacity-60">{clock(at)}</small>}
                          </span>
                          <small className="block" style={{ color: c.muted, opacity: state === "next" ? 0.6 : 1 }}>{hint}</small>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <aside className={kit.card.className} style={kit.card.style} aria-label="Your slip">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: c.muted }}>{order.store.name}</p>
              <p className="mt-1 text-center text-2xl font-bold" style={kit.h2.style}>Order #{order.number}</p>
              <p className="text-center text-xs" style={{ color: c.muted }}>{new Date(order.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
              <ul className="mt-5 space-y-2 border-y border-dashed py-4 text-sm" style={{ borderColor: c.border }}>
                {order.items.map((item, index) => (
                  <li key={index} className="flex justify-between gap-3"><span><b>{item.quantity}×</b> {item.name}</span><span className="shrink-0 font-semibold">{money(item.lineTotal)}</span></li>
                ))}
              </ul>
              <div className="mt-3 space-y-1.5 text-sm">
                <p className="flex justify-between opacity-80"><span>Subtotal</span><span>{money(order.subtotal)}</span></p>
                <p className="flex justify-between opacity-80"><span>Delivery</span><span>{order.deliveryFee ? money(order.deliveryFee) : "Free"}</span></p>
                <p className="flex justify-between text-lg font-bold"><span>Total</span><span style={kit.price}>{money(order.total)}</span></p>
              </div>
              <dl className="mt-4 space-y-1 border-t border-dashed pt-4 text-xs" style={{ borderColor: c.border }}>
                <div className="flex justify-between gap-4"><dt className="opacity-60">Deliver to</dt><dd className="text-right font-semibold">{order.address}</dd></div>
                <div className="flex justify-between gap-4"><dt className="opacity-60">Payment</dt><dd className="font-semibold uppercase">{order.paymentMethod === "cod" ? "Cash on delivery" : order.paymentMethod} · {order.paymentStatus}</dd></div>
              </dl>
              {order.store.phone && (
                <a href={`tel:${order.store.phone}`} className={`mt-5 inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-sm ${kit.ghost.className}`} style={kit.ghost.style}><Phone className="h-4 w-4" /> Call the restaurant</a>
              )}
              <a href={`${href("/")}#menu-section`} className={`mt-3 inline-flex w-full items-center justify-center px-5 py-3 ${kit.button.className}`} style={kit.button.style}>Order something else</a>
            </aside>
          </div>
        </div>
      </section>
    );
  };
}

/** Each design's pages, registered next to its home sections. */
export const pageSections = Object.fromEntries(
  Object.entries(kits).map(([name, kit]) => [name, { "product-detail": makeProductDetail(kit), checkout: makeCheckout(kit), track: makeTrack(kit) }])
);

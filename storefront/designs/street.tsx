"use client";

/** Street Pop: a street-food stall. Thick outlines, hard shadows, stickers and a running ticker. */
import React, { useState } from "react";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import {
  addressLine, bodyFont, c, CartButton, headingFont, Logo, navLinks, Photo, scrollTo, useDish,
  type NavbarSettings,
} from "./shared";
import { useHomePrefix } from "@/storefront/PageContext";

type Props = SectionComponentProps<Record<string, string>>;

const ink = c.text;
const loud: React.CSSProperties = { fontFamily: headingFont, textTransform: "uppercase" };
const outlined = (background: string, shadow = 5): React.CSSProperties => ({
  background,
  border: `3px solid ${ink}`,
  boxShadow: `${shadow}px ${shadow}px 0 ${ink}`,
});
const press = "transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5";
const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-8";

function Navbar({ settings, restaurant }: SectionComponentProps<NavbarSettings>) {
  const s = settings ?? {};
  const home = useHomePrefix();
  const message = s.announcementText ?? "Open late ★ Cash or card ★ Hot off the grill";
  return (
    <header className="sticky top-0 z-40 w-full" style={{ background: c.bg, color: ink, fontFamily: bodyFont }}>
      {s.showAnnouncement !== false && (
        <div className="overflow-hidden whitespace-nowrap py-2 text-sm" style={{ ...loud, background: ink, color: c.bg }}>
          <style>{`@keyframes pop-ticker { to { transform: translateX(-50%) } } @media (prefers-reduced-motion: reduce) { .pop-ticker { animation: none !important } }`}</style>
          <div className="pop-ticker inline-block" style={{ animation: "pop-ticker 28s linear infinite" }}>
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="px-6" aria-hidden={i > 0}>
                {i === 0 ? <T field="announcementText">{message}</T> : message}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className={`${wrap} py-3`}>
        <div className="flex items-center gap-4 rounded-2xl px-4 py-2.5" style={outlined(c.card, 4)}>
          <a href={home || "#"} className="flex items-center gap-2.5">
            <Logo restaurant={restaurant} className="h-10 w-10 rounded-lg border-2" style={{ background: c.surface, borderColor: ink }} />
            <span className="text-xl" style={loud}>{restaurant.name}</span>
          </a>
          <nav className="ml-6 hidden md:flex items-center gap-6 text-sm font-bold">
            {navLinks(s, home).map((link) => (
              <a key={link.field} href={link.href} className="hover:underline decoration-4 underline-offset-4"><T field={link.field}>{link.label}</T></a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <CartButton className="h-10 w-10 rounded-lg border-[3px]" style={{ borderColor: ink, background: c.surface }} />
            <a href="#menu-section" className={`hidden sm:inline-block rounded-lg px-4 py-2 text-sm ${press}`} style={{ ...loud, ...outlined(c.button, 3), color: c.onButton }}>
              <T field="ctaText">{s.ctaText ?? "Grab a bite"}</T>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function Hero({ settings = {}, restaurant }: Props) {
  return (
    <section style={{ background: c.surface, color: ink, borderBlock: `3px solid ${ink}`, fontFamily: bodyFont }}>
      <div className={`${wrap} grid items-center gap-12 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20`}>
        <div>
          <p className="inline-block -rotate-2 px-3 py-1 text-sm" style={{ ...loud, ...outlined(c.card, 3) }}>
            <T field="badge">{settings.badge ?? "Straight off the cart"}</T>
          </p>
          <h1 className="mt-6 text-5xl sm:text-7xl leading-[0.98]" style={loud}>
            <T field="title">{settings.title ?? restaurant.tagline}</T>
          </h1>
          <p className="mt-6 max-w-lg text-lg font-medium"><T field="subtitle">{settings.subtitle ?? restaurant.description}</T></p>
          <div className="mt-9 flex flex-wrap gap-5">
            <a href="#menu-section" className={`rounded-xl px-7 py-4 text-lg ${press}`} style={{ ...loud, ...outlined(c.button), color: c.onButton }}>
              <T field="primaryButtonText">{settings.primaryButtonText ?? "I'm hungry"}</T>
            </a>
            <a href="#categories-section" className={`rounded-xl px-7 py-4 text-lg ${press}`} style={{ ...loud, ...outlined(c.card) }}>
              <T field="secondaryButtonText">{settings.secondaryButtonText ?? "What's cooking"}</T>
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="relative aspect-[4/5] rotate-3 overflow-hidden rounded-3xl" style={outlined(c.card, 10)}>
            <Photo eager edit="image" src={settings.image} alt={restaurant.name} sizes="(max-width: 1024px) 100vw, 40vw" />
          </div>
          <span className="absolute -left-5 top-8 flex h-28 w-28 -rotate-12 items-center justify-center rounded-full p-3 text-center text-base leading-tight" style={{ ...loud, ...outlined(c.accent, 4) }}>
            <T field="chefTag">{settings.chefTag ?? "Extra saucy"}</T>
          </span>
          <span className="absolute -bottom-5 right-0 -rotate-2 rounded-lg px-4 py-2 text-sm" style={{ ...loud, ...outlined(c.primary, 4), color: c.onButton }}>
            ★ {restaurant.rating} · <T field="deliveryEstimate">{settings.deliveryEstimate ?? restaurant.deliveryTime}</T>
          </span>
        </div>
      </div>
    </section>
  );
}

function Categories({ settings = {}, categories }: Props) {
  const tiles = [c.primary, c.accent, c.surface, c.card];
  return (
    <section id="categories-section" className="scroll-mt-28 py-16" style={{ background: c.bg, color: ink, fontFamily: bodyFont }}>
      <div className={wrap}>
        <h2 className="text-4xl sm:text-5xl" style={loud}><T field="title">{settings.title ?? "Pick your poison"}</T></h2>
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category, i) => (
            <button key={category.id} type="button" data-texture-disabled onClick={() => scrollTo("menu-section")} className={`rounded-2xl p-3 text-left cursor-pointer ${press}`} style={outlined(tiles[i % tiles.length])}>
              <span className="relative block aspect-square overflow-hidden rounded-xl" style={{ border: `3px solid ${ink}` }}>
                <Photo src={category.image} fallbacks={category.fallbackImages} alt={category.name} sizes="200px" />
              </span>
              <span className="mt-3 block text-sm leading-tight" style={loud}>{category.name}</span>
              <span className="text-xs font-bold">{category.itemCount} items</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Dish({ product, currency }: { product: ProductData; currency: string }) {
  const dish = useDish(product, currency);
  return (
    <>
      <article onClick={dish.open} className={`flex gap-4 rounded-2xl p-4 ${dish.soldOut ? "opacity-50" : `cursor-pointer ${press}`}`} style={outlined(c.card, 6)}>
        <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl sm:h-40 sm:w-40" style={{ border: `3px solid ${ink}` }}>
          <Photo src={product.image} alt={product.name} sizes="160px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {product.badge && <span className="mb-1 self-start rounded px-2 text-[10px] font-bold uppercase" style={{ background: c.accent, border: `2px solid ${ink}` }}>{product.badge}</span>}
          <h3 className="text-lg leading-tight" style={loud}>{product.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs font-medium" style={{ color: c.muted }}>{product.description}</p>
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
            <span className="rounded-md px-2 py-1 text-base" style={{ ...loud, background: c.surface, border: `2px solid ${ink}` }}>
              {dish.price}
              {dish.originalPrice && <s className="ml-1.5 text-xs opacity-50">{dish.originalPrice}</s>}
            </span>
            <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} className={`rounded-lg px-4 py-2 text-sm cursor-pointer disabled:cursor-not-allowed ${press}`} style={{ ...loud, ...outlined(c.button, 3), color: c.onButton }}>
              {dish.soldOut ? "Gone" : dish.added ? "Yum ✓" : "Add +"}
            </button>
          </div>
        </div>
      </article>
      {dish.modal}
    </>
  );
}

function Menu({ settings = {}, products, categories, restaurant }: Props) {
  const [filter, setFilter] = useState("all");
  const shown = filter === "all" ? products : products.filter((p) => p.categoryId === filter);
  return (
    <section id="menu-section" className="scroll-mt-28 py-16" style={{ background: c.bg, color: ink, borderTop: `3px solid ${ink}`, fontFamily: bodyFont }}>
      <div className={wrap}>
        <h2 className="text-4xl sm:text-5xl" style={loud}><T field="title">{settings.title ?? "The goods"}</T></h2>
        <p className="mt-2 font-medium"><T field="subtitle">{settings.subtitle ?? "Cooked to order, wrapped to go"}</T></p>
        <div className="mt-7 flex flex-wrap gap-3">
          {[{ id: "all", name: "Everything" }, ...categories].map((category) => (
            <button key={category.id} type="button" data-texture-disabled aria-pressed={filter === category.id} onClick={() => setFilter(category.id)} className={`rounded-full px-4 py-2 text-xs cursor-pointer ${press}`} style={{ ...loud, ...outlined(filter === category.id ? c.accent : c.card, 3) }}>
              {category.name}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {shown.map((product) => <Dish key={product.id} product={product} currency={restaurant.currency} />)}
        </div>
      </div>
    </section>
  );
}

function Promo({ settings = {} }: Props) {
  return (
    <section id="promo-section" className="scroll-mt-28 py-16 text-center" style={{ background: c.primary, color: c.onButton, borderBlock: `3px solid ${ink}`, fontFamily: bodyFont }}>
      <div className={wrap}>
        <p className="text-sm" style={loud}><T field="eyebrow">{settings.eyebrow ?? "Psst, a deal"}</T></p>
        <h2 className="mx-auto mt-3 max-w-3xl text-4xl sm:text-6xl leading-none" style={loud}><T field="headline">{settings.headline ?? "Two wraps, one price"}</T></h2>
        <p className="mx-auto mt-4 max-w-md font-medium"><T field="subtext">{settings.subtext ?? "Say the magic word at checkout."}</T></p>
        <p className="mt-8 inline-block -rotate-2 rounded-2xl border-dashed px-10 py-4 text-3xl" style={{ ...loud, background: c.card, color: ink, border: `4px dashed ${ink}` }}>
          <T field="promoCode">{settings.promoCode ?? "POPTWO"}</T>
        </p>
        <p className="mt-4 text-xs font-bold"><T field="expiryText">{settings.expiryText ?? "While the grill is on"}</T></p>
      </div>
    </section>
  );
}

function Footer({ settings = {}, restaurant }: Props) {
  return (
    <footer id="footer-section" className="overflow-hidden pt-14" style={{ background: ink, color: c.bg, fontFamily: bodyFont }}>
      <div className={`${wrap} grid gap-8 text-sm sm:grid-cols-3`}>
        <div>
          <p className="mb-2 text-lg" style={{ ...loud, color: c.accent }}><T field="navTitle">{settings.navTitle ?? "Find the cart"}</T></p>
          <p>{addressLine(restaurant)}</p>
        </div>
        <div>
          <p className="mb-2 text-lg" style={{ ...loud, color: c.accent }}><T field="hoursTitle">{settings.hoursTitle ?? "We're on"}</T></p>
          <p>Mon–Fri: {restaurant.hours?.weekdays}</p>
          <p>Sat–Sun: {restaurant.hours?.weekends}</p>
        </div>
        <div>
          <p className="mb-2 text-lg" style={{ ...loud, color: c.accent }}><T field="newsletterTitle">{settings.newsletterTitle ?? "Holler"}</T></p>
          <p>{restaurant.phone}</p>
          <p>{restaurant.email}</p>
        </div>
      </div>
      <p className="mt-12 whitespace-nowrap text-center leading-none" style={{ ...loud, fontSize: "clamp(3rem, 12vw, 10rem)", color: c.primary }}>{restaurant.name}</p>
      <p className="py-4 text-center text-xs opacity-60"><T field="copyright">{settings.copyright ?? `© ${new Date().getFullYear()} ${restaurant.name}`}</T></p>
    </footer>
  );
}

export const street = { navbar: Navbar, hero: Hero, categories: Categories, "product-grid": Menu, promo: Promo, footer: Footer };

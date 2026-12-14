"use client";

/** Daily Bloom: a café and bakery. Soft rounded shapes, an arched photo and a bento-style menu. */
import React, { useState } from "react";
import { Plus, Check } from "lucide-react";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import {
  addressLine, bodyFont, c, CartButton, headingFont, Logo, navLinks, Photo, useDish,
  type NavbarSettings,
} from "./shared";
import { useHomePrefix } from "@/storefront/PageContext";

type Props = SectionComponentProps<Record<string, string>>;

const soft: React.CSSProperties = { fontFamily: headingFont, fontWeight: 600 };
const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-8";

function Navbar({ settings, restaurant }: SectionComponentProps<NavbarSettings>) {
  const s = settings ?? {};
  const home = useHomePrefix();
  return (
    <>
      {s.showAnnouncement !== false && (
        <p className="px-4 py-1.5 text-center text-xs font-medium" style={{ background: c.accent, color: "#2b1a10", fontFamily: bodyFont }}>
          <T field="announcementText">{s.announcementText ?? "Fresh bakes from 7am"}</T>
        </p>
      )}
      <header className="sticky top-0 z-40 w-full pt-3" style={{ color: c.text, fontFamily: bodyFont }}>
        <div className={wrap}>
          <div className="flex items-center gap-4 rounded-full border px-3 py-2 shadow-lg backdrop-blur-xl" style={{ background: c.card, borderColor: c.border }}>
            <a href={home || "#"} className="flex items-center gap-2.5 pl-1">
              <Logo restaurant={restaurant} className="h-10 w-10 rounded-full" style={{ background: c.surface, color: c.primary }} />
              <span className="text-xl" style={soft}>{restaurant.name}</span>
            </a>
            <nav className="mx-auto hidden md:flex items-center gap-1 rounded-full p-1 text-sm font-medium" style={{ background: c.surface }}>
              {navLinks(s, home).map((link) => (
                <a key={link.field} href={link.href} className="rounded-full px-4 py-1.5 hover:bg-white/70"><T field={link.field}>{link.label}</T></a>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <CartButton className="h-10 w-10 rounded-full" style={{ background: c.surface }} />
              <a href="#menu-section" className="hidden sm:inline-block rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: c.button, color: c.onButton }}>
                <T field="ctaText">{s.ctaText ?? "Order ahead"}</T>
              </a>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

function Hero({ settings = {}, restaurant }: Props) {
  return (
    <section className="relative overflow-hidden" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div aria-hidden="true" className="absolute -left-40 -top-24 h-96 w-96 rounded-full blur-3xl opacity-50" style={{ background: c.accent }} />
      <div className={`${wrap} relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-20`}>
        <div>
          <p className="text-sm font-semibold" style={{ color: c.primary }}>
            ✿ <T field="badge">{settings.badge ?? "Baked and brewed in house"}</T>
          </p>
          <h1 className="mt-4 text-5xl sm:text-6xl leading-[1.08]" style={soft}><T field="title">{settings.title ?? restaurant.tagline}</T></h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed" style={{ color: c.muted }}><T field="subtitle">{settings.subtitle ?? restaurant.description}</T></p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <a href="#menu-section" className="rounded-full px-8 py-3.5 font-semibold shadow-md" style={{ background: c.button, color: c.onButton }}>
              <T field="primaryButtonText">{settings.primaryButtonText ?? "Order for pickup"}</T>
            </a>
            <a href="#footer-section" className="font-semibold underline underline-offset-8" style={{ textDecorationColor: c.accent }}>
              <T field="secondaryButtonText">{settings.secondaryButtonText ?? "Visit the shop"}</T>
            </a>
          </div>
          <div className="mt-10 flex gap-8 text-sm">
            <p><span className="block text-2xl" style={soft}>{restaurant.rating}★</span><T field="reviewCount">{settings.reviewCount ?? `${restaurant.reviewCount}+ reviews`}</T></p>
            <p><span className="block text-2xl" style={soft}>{restaurant.deliveryTime}</span><T field="deliveryEstimate">{settings.deliveryEstimate ?? "to your door"}</T></p>
          </div>
        </div>
        <div className="relative mx-auto aspect-[4/5] w-full max-w-sm">
          <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-t-full rounded-b-[2rem]" style={{ background: c.surface }} />
          <div className="absolute inset-0 overflow-hidden rounded-t-full rounded-b-[2rem] shadow-xl">
            <Photo eager edit="image" src={settings.image} alt={restaurant.name} sizes="(max-width: 1024px) 100vw, 40vw" />
          </div>
          <p className="absolute -left-6 bottom-8 max-w-48 rounded-2xl p-4 text-xs shadow-xl" style={{ background: c.card }}>
            <span className="block text-base" style={soft}><T field="chefTitle">{settings.chefTitle ?? "Today's loaf"}</T></span>
            <T field="chefText">{settings.chefText ?? "Slow-risen overnight sourdough"}</T>
          </p>
        </div>
      </div>
    </section>
  );
}

/** The category chips live with the menu they filter; this section only introduces it. */
function Categories({ settings = {}, categories }: Props) {
  return (
    <section id="categories-section" className="scroll-mt-28 pt-6" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className={wrap}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.slice(0, 5).map((category) => (
            <a key={category.id} href="#menu-section" className="flex items-center gap-3 rounded-full border p-2 pr-4 transition-shadow hover:shadow-md" style={{ background: c.card, borderColor: c.border }}>
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full"><Photo src={category.image} fallbacks={category.fallbackImages} alt="" sizes="48px" /></span>
              <span className="min-w-0 text-sm font-semibold leading-tight">{category.name}</span>
            </a>
          ))}
        </div>
        <p className="mt-3 text-center text-xs" style={{ color: c.muted }}><T field="subtitle">{settings.subtitle ?? "Tap a favourite to jump to the menu"}</T></p>
      </div>
    </section>
  );
}

function Dish({ product, currency, featured }: { product: ProductData; currency: string; featured: boolean }) {
  const dish = useDish(product, currency);
  const addButton = (
    <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} aria-label={`Add ${product.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-40" style={{ background: c.button, color: c.onButton }}>
      {dish.added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
    </button>
  );
  const price = (
    <span className="text-lg" style={soft}>
      {dish.soldOut ? "Sold out" : dish.price}
      {dish.originalPrice && <s className="ml-2 text-sm opacity-50">{dish.originalPrice}</s>}
    </span>
  );

  return (
    <>
      {featured ? (
        <article onClick={dish.open} className="relative min-h-80 overflow-hidden rounded-[2rem] cursor-pointer md:col-span-2 md:row-span-2">
          <Photo src={product.image} alt={product.name} sizes="(max-width: 768px) 100vw, 66vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white">
            <div>
              <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: c.accent, color: "#2b1a10" }}>{product.badge || "House favourite"}</span>
              <h3 className="mt-3 text-3xl" style={soft}>{product.name}</h3>
              <p className="mt-1 max-w-md text-sm opacity-85 line-clamp-2">{product.description}</p>
              <p className="mt-2">{price}</p>
            </div>
            {addButton}
          </div>
        </article>
      ) : (
        <article onClick={dish.open} className={`flex flex-col rounded-[2rem] border p-3 transition-shadow ${dish.soldOut ? "opacity-60" : "cursor-pointer hover:shadow-xl"}`} style={{ background: c.card, borderColor: c.border }}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl"><Photo src={product.image} alt={product.name} sizes="(max-width: 768px) 100vw, 33vw" /></div>
          <h3 className="mt-3 px-2 text-lg leading-tight" style={soft}>{product.name}</h3>
          <p className="mt-1 px-2 text-xs line-clamp-2" style={{ color: c.muted }}>{product.description}</p>
          <div className="mt-auto flex items-center justify-between px-2 pt-3">{price}{addButton}</div>
        </article>
      )}
      {dish.modal}
    </>
  );
}

function Menu({ settings = {}, products, categories, restaurant }: Props) {
  const [filter, setFilter] = useState("all");
  const shown = filter === "all" ? products : products.filter((p) => p.categoryId === filter);
  return (
    <section id="menu-section" className="scroll-mt-28 py-16" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h2 className="text-4xl" style={soft}><T field="title">{settings.title ?? "From the counter"}</T></h2>
            <p className="mt-1" style={{ color: c.muted }}><T field="subtitle">{settings.subtitle ?? "Made this morning"}</T></p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-3xl p-1" style={{ background: c.surface }}>
            {[{ id: "all", name: "All" }, ...categories].map((category) => (
              <button key={category.id} type="button" data-texture-disabled aria-pressed={filter === category.id} onClick={() => setFilter(category.id)} className="rounded-full px-4 py-2 text-xs font-semibold cursor-pointer" style={filter === category.id ? { background: c.card, boxShadow: "0 2px 8px rgba(0,0,0,0.1)" } : undefined}>
                {category.name}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {shown.map((product, i) => <Dish key={`${filter}-${product.id}`} product={product} currency={restaurant.currency} featured={i === 0} />)}
        </div>
      </div>
    </section>
  );
}

function Promo({ settings = {} }: Props) {
  return (
    <section id="promo-section" className="scroll-mt-28 pb-16" style={{ background: c.bg, fontFamily: bodyFont }}>
      <div className={wrap}>
        <div className="grid items-center gap-8 rounded-[3rem] p-8 sm:p-12 md:grid-cols-[1fr_auto]" style={{ background: c.surface, color: c.text }}>
          <div>
            <p className="text-sm font-semibold" style={{ color: c.primary }}><T field="eyebrow">{settings.eyebrow ?? "A little treat"}</T></p>
            <h2 className="mt-2 text-4xl leading-tight" style={soft}><T field="headline">{settings.headline ?? "Coffee's on us"}</T></h2>
            <p className="mt-3 max-w-md" style={{ color: c.muted }}><T field="subtext">{settings.subtext ?? "Add the code to your first order."}</T></p>
            <p className="mt-6 inline-block rounded-full border-2 border-dashed px-6 py-2.5 font-mono text-lg font-bold tracking-widest" style={{ borderColor: c.primary, background: c.card }}>
              <T field="promoCode">{settings.promoCode ?? "BLOOM"}</T>
            </p>
            <p className="mt-3 text-xs" style={{ color: c.muted }}><T field="expiryText">{settings.expiryText ?? "Weekdays before noon"}</T></p>
          </div>
          <div className="relative mx-auto h-56 w-56 overflow-hidden rounded-full border-8 shadow-xl sm:h-64 sm:w-64" style={{ borderColor: c.card }}>
            <Photo edit="bannerImage" src={settings.bannerImage} alt="" sizes="256px" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer({ settings = {}, restaurant }: Props) {
  return (
    <footer id="footer-section" className="rounded-t-[3rem] py-14" style={{ background: c.secondary, color: "#f3f5ef", fontFamily: bodyFont }}>
      <div className={`${wrap} grid gap-10 text-sm md:grid-cols-[1.5fr_1fr_1fr]`}>
        <div>
          <p className="text-3xl" style={soft}>{restaurant.name}</p>
          <p className="mt-2 opacity-70"><T field="caption">{settings.caption ?? "Café & bakery"}</T></p>
        </div>
        <div className="space-y-1 opacity-85">
          <p className="mb-2 text-base" style={soft}><T field="hoursTitle">{settings.hoursTitle ?? "Opening hours"}</T></p>
          <p>Mon–Fri: {restaurant.hours?.weekdays}</p>
          <p>Sat–Sun: {restaurant.hours?.weekends}</p>
        </div>
        <div className="space-y-1 opacity-85">
          <p className="mb-2 text-base" style={soft}><T field="navTitle">{settings.navTitle ?? "Say hello"}</T></p>
          <p>{addressLine(restaurant)}</p>
          <p>{restaurant.phone}</p>
          <p>{restaurant.email}</p>
        </div>
      </div>
      <p className={`${wrap} mt-10 text-xs opacity-50`}><T field="copyright">{settings.copyright ?? `© ${new Date().getFullYear()} ${restaurant.name}`}</T></p>
    </footer>
  );
}

export const bloom = { navbar: Navbar, hero: Hero, categories: Categories, "product-grid": Menu, promo: Promo, footer: Footer };

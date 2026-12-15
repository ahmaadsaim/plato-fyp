"use client";

/** Crunch Counter: a quick-service chain. Loud colour blocks, stripes, tall capitals, big order buttons. */
import React from "react";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import {
  addressLine, bodyFont, c, CartButton, categoryAnchor, groupMenu, headingFont, Logo, navLinks,
  Photo, scrollTo, useDish, type NavbarSettings,
} from "./shared";
import { useHomePrefix } from "@/storefront/PageContext";

type Props = SectionComponentProps<Record<string, string>>;

const tall: React.CSSProperties = { fontFamily: headingFont, textTransform: "uppercase" };
const stripes = `repeating-linear-gradient(90deg, ${c.primary} 0 22px, transparent 22px 44px)`;
const wrap = "mx-auto w-full max-w-7xl px-4 sm:px-8";

function Stripes({ className = "h-3" }: { className?: string }) {
  return <div aria-hidden="true" className={className} style={{ background: stripes }} />;
}

function Navbar({ settings, restaurant }: SectionComponentProps<NavbarSettings>) {
  const s = settings ?? {};
  const home = useHomePrefix();
  return (
    <header className="sticky top-0 z-40 w-full" style={{ background: c.card, color: c.text, fontFamily: bodyFont }}>
      {s.showAnnouncement !== false && (
        <p className="px-4 py-1.5 text-center text-xs font-semibold" style={{ background: c.secondary, color: "#fff" }}>
          <T field="announcementText">{s.announcementText ?? "Hot, crisp and ready in 20 minutes"}</T>
        </p>
      )}
      <div className={`${wrap} flex h-18 items-center gap-6`}>
        <a href={home || "#"} className="flex items-center gap-3 shrink-0">
          <Logo restaurant={restaurant} className="h-11 w-11 rounded-full" style={{ background: c.primary, color: c.onButton }} />
          <span className="text-2xl leading-none" style={tall}>{restaurant.name}</span>
        </a>
        <nav className="hidden lg:flex items-center gap-7 text-lg" style={tall}>
          {navLinks(s, home).map((link) => (
            <a key={link.field} href={link.href} className="hover:opacity-60"><T field={link.field}>{link.label}</T></a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <CartButton className="h-11 w-11 rounded-full border-2" style={{ borderColor: c.text }} />
          <a href="#menu-section" className="hidden sm:inline-flex rounded-full px-6 py-2.5 text-lg" style={{ ...tall, background: c.button, color: c.onButton }}>
            <T field="ctaText">{s.ctaText ?? "Start order"}</T>
          </a>
        </div>
      </div>
      <Stripes className="h-2" />
    </header>
  );
}

function Hero({ settings = {}, restaurant }: Props) {
  return (
    <section className="relative overflow-hidden" style={{ background: c.primary, color: c.onButton, fontFamily: bodyFont }}>
      <div className={`${wrap} grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20`}>
        <div>
          <p className="mb-4 inline-block px-3 py-1 text-sm" style={{ ...tall, background: c.onButton, color: c.primary }}>
            <T field="badge">{settings.badge ?? "New: the double crunch box"}</T>
          </p>
          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold leading-[0.92]" style={tall}>
            <T field="title">{settings.title ?? restaurant.tagline}</T>
          </h1>
          <p className="mt-5 max-w-md text-lg opacity-90"><T field="subtitle">{settings.subtitle ?? restaurant.description}</T></p>
          <div className="mt-8 flex flex-wrap gap-3 text-xl" style={tall}>
            <a href="#menu-section" className="rounded-full px-8 py-3" style={{ background: c.onButton, color: c.primary }}>
              <T field="primaryButtonText">{settings.primaryButtonText ?? "Order now"}</T>
            </a>
            <a href="#categories-section" className="rounded-full border-2 border-current px-8 py-3">
              <T field="secondaryButtonText">{settings.secondaryButtonText ?? "See the menu"}</T>
            </a>
          </div>
          <p className="mt-7 text-sm font-semibold opacity-90">
            ★ {restaurant.rating} (<T field="reviewCount">{settings.reviewCount ?? `${restaurant.reviewCount}+ reviews`}</T>) ·{" "}
            <T field="deliveryEstimate">{settings.deliveryEstimate ?? `${restaurant.deliveryTime} delivery`}</T>
          </p>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-lg">
          <div className="absolute inset-0 overflow-hidden rounded-full border-[14px]" style={{ borderColor: c.onButton }}>
            <Photo eager edit="image" src={settings.image} alt={restaurant.name} sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
          <div
            className="absolute -bottom-2 -left-2 flex h-32 w-32 -rotate-12 items-center justify-center rounded-full p-3 text-center text-2xl leading-none shadow-xl"
            style={{ ...tall, background: c.secondary, color: "#fff" }}
          >
            <T field="chefTag">{settings.chefTag ?? "Fresh fried"}</T>
          </div>
        </div>
      </div>
      <Stripes className="h-5 brightness-0 invert opacity-90" />
    </section>
  );
}

function Categories({ settings = {}, categories }: Props) {
  return (
    <section id="categories-section" className="scroll-mt-28" style={{ background: c.surface, color: c.text, fontFamily: bodyFont }}>
      <div className={`${wrap} py-10`}>
        <h2 className="text-3xl" style={tall}><T field="title">{settings.title ?? "What are you craving?"}</T></h2>
        <div className="mt-6 flex gap-6 overflow-x-auto pb-3">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              data-texture-disabled
              onClick={() => scrollTo(categoryAnchor(category))}
              className="group w-28 shrink-0 text-center cursor-pointer"
            >
              <span className="relative block h-28 w-28 overflow-hidden rounded-full border-4 transition-transform group-hover:scale-105" style={{ borderColor: c.primary }}>
                <Photo src={category.image} fallbacks={category.fallbackImages} alt={category.name} sizes="112px" />
              </span>
              <span className="mt-2 block text-lg leading-tight" style={tall}>{category.name}</span>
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
      <article
        onClick={dish.open}
        className={`flex flex-col overflow-hidden rounded-2xl border-2 transition-shadow ${dish.soldOut ? "opacity-50" : "cursor-pointer hover:shadow-xl"}`}
        style={{ background: c.card, borderColor: c.border }}
      >
        <div className="relative aspect-square">
          <Photo src={product.image} alt={product.name} sizes="(max-width: 640px) 50vw, 25vw" />
          {product.badge && (
            <span className="absolute left-0 top-3 px-3 py-1 text-sm" style={{ ...tall, background: c.primary, color: c.onButton }}>{product.badge}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h4 className="text-xl leading-tight" style={tall}>{product.name}</h4>
          <p className="mt-1 line-clamp-2 text-xs" style={{ color: c.muted }}>{product.description}</p>
          <p className="mt-auto pt-3 text-2xl" style={tall}>
            {dish.price}
            {dish.originalPrice && <s className="ml-2 text-base opacity-40">{dish.originalPrice}</s>}
          </p>
          <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} className="mt-2 w-full rounded-full py-2.5 text-lg cursor-pointer disabled:cursor-not-allowed" style={{ ...tall, background: c.button, color: c.onButton }}>
            {dish.soldOut ? "Sold out" : dish.added ? "Added ✓" : "Add to order"}
          </button>
        </div>
      </article>
      {dish.modal}
    </>
  );
}

function Menu({ settings = {}, products, categories, restaurant }: Props) {
  return (
    <section id="menu-section" className="scroll-mt-28 py-14" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className={wrap}>
        <h2 className="text-5xl sm:text-6xl leading-none" style={tall}><T field="title">{settings.title ?? "The menu"}</T></h2>
        <p className="mt-2" style={{ color: c.muted }}><T field="subtitle">{settings.subtitle ?? "Made when you order it"}</T></p>
        {groupMenu(products, categories).map(({ category, items }) => (
          <div key={category.id} id={categoryAnchor(category)} className="scroll-mt-32 pt-12">
            <div className="mb-5 flex items-center gap-4">
              <h3 className="text-3xl shrink-0" style={tall}>{category.name}</h3>
              <div aria-hidden="true" className="h-4 flex-1" style={{ background: stripes }} />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {items.map((product) => <Dish key={product.id} product={product} currency={restaurant.currency} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Promo({ settings = {} }: Props) {
  return (
    <section id="promo-section" className="scroll-mt-28" style={{ background: c.secondary, color: "#fff", fontFamily: bodyFont }}>
      <div className="grid lg:grid-cols-2">
        <div className="relative min-h-72">
          <Photo edit="bannerImage" src={settings.bannerImage} alt="" sizes="(max-width: 1024px) 100vw, 50vw" />
        </div>
        <div className="px-6 py-14 sm:px-12">
          <p className="text-lg" style={{ ...tall, color: c.primary }}><T field="eyebrow">{settings.eyebrow ?? "Today's deal"}</T></p>
          <h2 className="mt-2 text-5xl leading-none" style={tall}><T field="headline">{settings.headline ?? "Feed four for less"}</T></h2>
          <p className="mt-4 max-w-md opacity-80"><T field="subtext">{settings.subtext ?? "Use the code at checkout."}</T></p>
          <p className="mt-6 inline-block border-4 border-dashed px-6 py-3 text-4xl tracking-widest" style={{ ...tall, borderColor: c.primary }}>
            <T field="promoCode">{settings.promoCode ?? "CRUNCH20"}</T>
          </p>
          <p className="mt-3 text-xs opacity-60"><T field="expiryText">{settings.expiryText ?? "Limited time"}</T></p>
        </div>
      </div>
    </section>
  );
}

function Footer({ settings = {}, restaurant }: Props) {
  return (
    <footer id="footer-section" style={{ background: "#0d0b0a", color: "#fff", fontFamily: bodyFont }}>
      <Stripes />
      <div className={`${wrap} grid gap-10 py-14 md:grid-cols-3`}>
        <div>
          <p className="text-4xl leading-none" style={tall}>{restaurant.name}</p>
          <p className="mt-3 text-sm opacity-60"><T field="caption">{settings.caption ?? "Crisp. Hot. Every time."}</T></p>
        </div>
        <div className="text-sm space-y-1.5 opacity-80">
          <p className="text-xl opacity-100" style={tall}><T field="hoursTitle">{settings.hoursTitle ?? "Opening hours"}</T></p>
          <p>Mon–Fri: {restaurant.hours?.weekdays}</p>
          <p>Sat–Sun: {restaurant.hours?.weekends}</p>
        </div>
        <div className="text-sm space-y-1.5 opacity-80">
          <p className="text-xl" style={tall}><T field="navTitle">{settings.navTitle ?? "Find us"}</T></p>
          <p>{addressLine(restaurant)}</p>
          <p>{restaurant.phone}</p>
          <p>{restaurant.email}</p>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-xs opacity-50">
        <T field="copyright">{settings.copyright ?? `© ${new Date().getFullYear()} ${restaurant.name}`}</T>
      </p>
    </footer>
  );
}

export const crunch = { navbar: Navbar, hero: Hero, categories: Categories, "product-grid": Menu, promo: Promo, footer: Footer };

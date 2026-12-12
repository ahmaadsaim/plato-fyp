"use client";

/** Maison Table: fine dining. A magazine-like page with a printed-style menu, thin rules and space. */
import React from "react";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import {
  addressLine, bodyFont, c, CartButton, categoryAnchor, groupMenu, headingFont, Logo, navLinks,
  Photo, scrollTo, useDish, type NavbarSettings,
} from "./shared";
import { useHomePrefix } from "@/storefront/PageContext";

type Props = SectionComponentProps<Record<string, string>>;

const serif: React.CSSProperties = { fontFamily: headingFont, fontWeight: 400 };
const caps = "text-[11px] uppercase tracking-[0.32em]";

function Rule() {
  return (
    <div aria-hidden="true" className="mx-auto flex w-40 items-center gap-3" style={{ color: c.primary }}>
      <span className="h-px flex-1 bg-current" />
      <span className="text-xs">◆</span>
      <span className="h-px flex-1 bg-current" />
    </div>
  );
}

function Navbar({ settings, restaurant }: SectionComponentProps<NavbarSettings>) {
  const s = settings ?? {};
  const home = useHomePrefix();
  const links = navLinks(s, home);
  const side = (half: typeof links) => (
    <nav className={`hidden lg:flex items-center gap-10 ${caps}`}>
      {half.map((link) => (
        <a key={link.field} href={link.href} className="hover:opacity-60"><T field={link.field}>{link.label}</T></a>
      ))}
    </nav>
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b" style={{ background: c.bg, color: c.text, borderColor: c.border, fontFamily: bodyFont }}>
      {s.showAnnouncement !== false && (
        <p className={`border-b py-2 text-center ${caps}`} style={{ borderColor: c.border, color: c.primary }}>
          <T field="announcementText">{s.announcementText ?? "Reservations and takeaway, nightly from six"}</T>
        </p>
      )}
      <div className="mx-auto grid h-20 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-6 px-4 sm:px-8">
        <div className="justify-self-start">{side(links.slice(0, 2))}</div>
        <a href={home || "#"} className="flex items-center gap-3">
          <Logo restaurant={restaurant} className="h-9 w-9 rounded-full border" style={{ borderColor: c.primary, color: c.primary }} />
          <span className="text-2xl sm:text-3xl tracking-wide" style={serif}>{restaurant.name}</span>
        </a>
        <div className="flex items-center gap-8 justify-self-end">
          {side(links.slice(2))}
          <CartButton className="h-9 w-9" />
        </div>
      </div>
    </header>
  );
}

function Hero({ settings = {}, restaurant }: Props) {
  return (
    <section className="relative flex min-h-[36rem] items-center justify-center px-6 py-24 text-center text-white" style={{ fontFamily: bodyFont }}>
      <Photo eager edit="image" src={settings.image} alt={restaurant.name} sizes="100vw" />
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative max-w-3xl">
        <p className={caps}><T field="badge">{settings.badge ?? "Seasonal tasting kitchen"}</T></p>
        <h1 className="mt-6 text-5xl sm:text-7xl leading-[1.05]" style={serif}>
          <T field="title">{settings.title ?? restaurant.tagline}</T>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg italic opacity-85" style={serif}>
          <T field="subtitle">{settings.subtitle ?? restaurant.description}</T>
        </p>
        <div className={`mt-10 flex flex-wrap items-center justify-center gap-6 ${caps}`}>
          <a href="#menu-section" className="border border-white px-9 py-4 hover:bg-white hover:text-black transition-colors">
            <T field="primaryButtonText">{settings.primaryButtonText ?? "View the menu"}</T>
          </a>
          <a href="#footer-section" className="border-b border-white/60 pb-1">
            <T field="secondaryButtonText">{settings.secondaryButtonText ?? "Plan your visit"}</T>
          </a>
        </div>
      </div>
    </section>
  );
}

function Categories({ settings = {}, categories }: Props) {
  return (
    <section id="categories-section" className="scroll-mt-32 px-6 pt-20 text-center" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <p className={caps} style={{ color: c.primary }}><T field="eyebrow">{settings.eyebrow ?? "The courses"}</T></p>
      <h2 className="mt-4 text-4xl sm:text-5xl" style={serif}><T field="title">{settings.title ?? "À la carte"}</T></h2>
      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3">
        {categories.map((category) => (
          <button key={category.id} type="button" data-texture-disabled onClick={() => scrollTo(categoryAnchor(category))} className="border-b border-transparent text-xl italic cursor-pointer hover:border-current" style={serif}>
            {category.name}
          </button>
        ))}
      </div>
    </section>
  );
}

function Dish({ product, currency }: { product: ProductData; currency: string }) {
  const dish = useDish(product, currency);
  return (
    <>
      <article onClick={dish.open} className={`group py-5 ${dish.soldOut ? "opacity-45" : "cursor-pointer"}`}>
        <div className="flex items-baseline gap-3">
          <h4 className="text-2xl leading-tight" style={serif}>{product.name}</h4>
          <span aria-hidden="true" className="min-w-6 flex-1 border-b border-dotted" style={{ borderColor: c.primary }} />
          <span className="text-xl whitespace-nowrap" style={serif}>
            {dish.originalPrice && <s className="mr-2 text-base opacity-40">{dish.originalPrice}</s>}
            {dish.price}
          </span>
        </div>
        <div className="mt-1 flex items-start justify-between gap-4">
          <p className="max-w-md text-sm italic" style={{ color: c.muted }}>
            {product.description}
            {product.badge && <span className="ml-2 not-italic" style={{ color: c.primary }}>· {product.badge}</span>}
          </p>
          <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} className={`shrink-0 cursor-pointer disabled:cursor-not-allowed ${caps}`} style={{ color: c.primary }}>
            {dish.soldOut ? "Sold out" : dish.added ? "Added" : "+ Add"}
          </button>
        </div>
      </article>
      {dish.modal}
    </>
  );
}

function Menu({ settings = {}, products, categories, restaurant }: Props) {
  return (
    <section id="menu-section" className="scroll-mt-32 px-6 py-16" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className="mx-auto max-w-5xl border px-6 py-12 sm:px-14" style={{ background: c.card, borderColor: c.border }}>
        <div className="text-center">
          <Rule />
          <h2 className="mt-6 text-4xl" style={serif}><T field="title">{settings.title ?? "This evening"}</T></h2>
          <p className="mt-2 text-base italic" style={{ color: c.muted }}>
            <T field="subtitle">{settings.subtitle ?? "Our kitchen changes with the market"}</T>
          </p>
        </div>
        {groupMenu(products, categories).map(({ category, items }) => (
          <div key={category.id} id={categoryAnchor(category)} className="scroll-mt-36 pt-12">
            <h3 className={`mb-3 text-center ${caps}`} style={{ color: c.primary }}>{category.name}</h3>
            <div className="grid gap-x-14 md:grid-cols-2">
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
    <section id="promo-section" className="scroll-mt-32" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className="grid md:grid-cols-2">
        <div className="relative min-h-96"><Photo edit="bannerImage" src={settings.bannerImage} alt="" sizes="(max-width: 768px) 100vw, 50vw" /></div>
        <div className="flex flex-col items-center justify-center px-8 py-16 text-center" style={{ background: c.secondary, color: c.bg }}>
          <p className={caps}><T field="eyebrow">{settings.eyebrow ?? "An invitation"}</T></p>
          <h2 className="mt-5 max-w-sm text-4xl leading-tight" style={serif}><T field="headline">{settings.headline ?? "A glass on the house"}</T></h2>
          <p className="mt-4 max-w-sm text-base italic opacity-80" style={serif}><T field="subtext">{settings.subtext ?? "Quote the word below with your first order."}</T></p>
          <p className="mt-8 border-y px-10 py-3 text-2xl tracking-[0.4em]" style={{ ...serif, borderColor: c.primary }}>
            <T field="promoCode">{settings.promoCode ?? "MAISON"}</T>
          </p>
          <p className={`mt-6 opacity-60 ${caps}`}><T field="expiryText">{settings.expiryText ?? "Tuesday to Thursday"}</T></p>
        </div>
      </div>
    </section>
  );
}

function Footer({ settings = {}, restaurant }: Props) {
  return (
    <footer id="footer-section" className="px-6 py-20 text-center" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <Rule />
      <p className="mt-8 text-4xl" style={serif}>{restaurant.name}</p>
      <p className="mt-2 text-base italic" style={{ color: c.muted }}><T field="caption">{settings.caption ?? "Dining room & cellar"}</T></p>
      <div className="mx-auto mt-10 grid max-w-3xl gap-8 text-sm sm:grid-cols-3">
        <div>
          <p className={`mb-2 ${caps}`} style={{ color: c.primary }}><T field="navTitle">{settings.navTitle ?? "Address"}</T></p>
          <p>{addressLine(restaurant)}</p>
        </div>
        <div>
          <p className={`mb-2 ${caps}`} style={{ color: c.primary }}><T field="hoursTitle">{settings.hoursTitle ?? "Hours"}</T></p>
          <p>Mon–Fri: {restaurant.hours?.weekdays}</p>
          <p>Sat–Sun: {restaurant.hours?.weekends}</p>
        </div>
        <div>
          <p className={`mb-2 ${caps}`} style={{ color: c.primary }}><T field="newsletterTitle">{settings.newsletterTitle ?? "Reservations"}</T></p>
          <p>{restaurant.phone}</p>
          <p>{restaurant.email}</p>
        </div>
      </div>
      <p className={`mt-14 opacity-50 ${caps}`}><T field="copyright">{settings.copyright ?? `© ${new Date().getFullYear()} ${restaurant.name}`}</T></p>
    </footer>
  );
}

export const maison = { navbar: Navbar, hero: Hero, categories: Categories, "product-grid": Menu, promo: Promo, footer: Footer };

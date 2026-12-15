"use client";

/**
 * The flexible design. Nothing about its layout is fixed: every section reads what the designer (the AI)
 * decided for it in its settings: the header's layout, links and buttons, the hero's shape and colours,
 * how dishes are shown, the section order and so on. Colours, fonts and corners come from the theme.
 */
import React, { useEffect, useState } from "react";
import { Menu as MenuIcon, Plus, Search, ShoppingBag, Star, X } from "lucide-react";
import type { ProductData, SectionComponentProps } from "@/lib/theme/types";
import { EditableText as T } from "@/storefront/EditableText";
import { useStoreSafe } from "@/storefront/context/StoreContext";
import { useHomePrefix } from "@/storefront/PageContext";
import { addressLine, bodyFont, c, CartButton, categoryAnchor, groupMenu, headingFont, Logo, Photo, scrollTo, useDish } from "./shared";
import { pageSections } from "./pages";

type Props = SectionComponentProps<Record<string, unknown>>;
type Tone = "light" | "surface" | "dark" | "brand" | "accent";
type Target = "menu" | "categories" | "deals" | "contact" | "cart" | "call";
interface Btn {
  label: string;
  goes_to: Target;
  style: "solid" | "outline" | "soft";
}

const mix = (colour: string, percent: number) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
const onPrimary = "var(--theme-color-on-primary, var(--theme-color-button-text))";
const onAccent = "var(--theme-color-on-accent, var(--theme-color-text))";

/** Background, text, quiet text and line colours for each kind of coloured band. */
const TONES: Record<Tone, { bg: string; fg: string; mute: string; line: string }> = {
  light: { bg: c.card, fg: c.text, mute: c.muted, line: c.border },
  surface: { bg: c.surface, fg: c.text, mute: c.muted, line: c.border },
  dark: { bg: c.text, fg: c.bg, mute: mix(c.bg, 72), line: mix(c.bg, 25) },
  brand: { bg: c.primary, fg: onPrimary, mute: mix(onPrimary, 80), line: mix(onPrimary, 30) },
  accent: { bg: c.accent, fg: onAccent, mute: mix(onAccent, 80), line: mix(onAccent, 30) },
};
const tone = (name: unknown, fallback: Tone = "light") => TONES[(typeof name === "string" && Object.hasOwn(TONES, name) ? name : fallback) as Tone];

const wrap = "mx-auto w-full max-w-7xl px-4 sm:px-8";
const PAD = { compact: "py-8", comfortable: "py-12", spacious: "py-20" } as const;
const pad = (density: unknown) => PAD[(typeof density === "string" && density in PAD ? density : "comfortable") as keyof typeof PAD];
const radius = (shape: unknown) => (shape === "pill" ? 9999 : shape === "square" ? 2 : 12);
const heading: React.CSSProperties = { fontFamily: headingFont, fontWeight: 700 };

function hrefFor(target: Target, home: string, phone: string) {
  if (target === "call") return `tel:${phone}`;
  const anchor = { menu: "menu-section", categories: "categories-section", deals: "promo-section", contact: "footer-section", cart: "menu-section" }[target];
  return `${home}#${anchor}`;
}

function buttonLook(style: Btn["style"], on: Tone): React.CSSProperties {
  const t = TONES[on];
  const light = on === "light" || on === "surface";
  if (style === "outline") return { border: `2px solid ${t.fg}`, color: t.fg, background: "transparent" };
  if (style === "soft") return { background: mix(t.fg, 14), color: t.fg };
  return light ? { background: c.button, color: c.onButton } : { background: t.fg, color: t.bg };
}

function Action({ button, on, shape, field, phone, small }: { button: Btn; on: Tone; shape: unknown; field: string; phone: string; small?: boolean }) {
  const store = useStoreSafe();
  const home = useHomePrefix();
  const className = `inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold cursor-pointer ${small ? "px-4 py-2 text-sm" : "px-6 py-3 text-base"}`;
  const style = { ...buttonLook(button.style, on), borderRadius: radius(shape) };
  if (button.goes_to === "cart") {
    return (
      <button type="button" data-texture-disabled onClick={() => store?.setCartOpen(true)} className={className} style={style}>
        <T field={field}>{button.label}</T>
      </button>
    );
  }
  return (
    <a href={hrefFor(button.goes_to, home, phone)} className={className} style={style}>
      <T field={field}>{button.label}</T>
    </a>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function SearchBox({ line, mobile }: { line: string; mobile?: boolean }) {
  const home = useHomePrefix();
  const [text, setText] = useState("");
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (home) return void (window.location.href = `${home}#menu-section`);
        window.dispatchEvent(new CustomEvent("plato:search", { detail: text.trim() }));
        scrollTo("menu-section");
      }}
      className={`items-center gap-2 rounded-full border px-3 py-1.5 ${mobile ? "flex w-full" : "hidden md:flex"}`}
      style={{ borderColor: line }}
    >
      <Search className="h-4 w-4 shrink-0 opacity-60" />
      <input
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          if (!home) window.dispatchEvent(new CustomEvent("plato:search", { detail: event.target.value.trim() }));
        }}
        aria-label="Search the menu"
        placeholder="Search dishes"
        className={`min-w-0 bg-transparent text-sm focus:outline-none ${mobile ? "w-full" : "w-32 lg:w-44"}`}
      />
    </form>
  );
}

function CartControl({ kind, on, shape }: { kind: unknown; on: Tone; shape: unknown }) {
  const store = useStoreSafe();
  const t = TONES[on];
  if (kind !== "pill") return <CartButton className="h-10 w-10 rounded-full border" style={{ borderColor: t.line }} />;
  const count = store?.cartItems.reduce((total, item) => total + item.quantity, 0) ?? 0;
  return (
    <button
      type="button"
      data-texture-disabled
      onClick={() => store?.setCartOpen(true)}
      aria-label={`Open cart, ${count} items`}
      className="flex items-center gap-2 px-4 py-2 text-sm font-bold cursor-pointer"
      style={{ ...buttonLook("solid", on), borderRadius: radius(shape) }}
    >
      <ShoppingBag className="h-4 w-4" /> Cart <span className="rounded-full px-1.5 text-xs" style={{ background: mix(on === "light" || on === "surface" ? c.onButton : t.bg, 25) }}>{count}</span>
    </button>
  );
}

function Navbar({ settings, restaurant }: Props) {
  const s = (settings ?? {}) as {
    layout?: string; tone?: string; sticky?: boolean; announcementText?: string; search?: boolean; cart?: string; buttonShape?: string;
    links?: { label: string; goes_to: Target }[]; buttons?: Btn[]; hasCategories?: boolean; hasPromo?: boolean;
  };
  const home = useHomePrefix();
  const [open, setOpen] = useState(false);
  const name = (s.tone as Tone) ?? "light";
  const t = tone(s.tone);
  const links = (s.links ?? []).filter((link) => !(link.goes_to === "categories" && s.hasCategories === false) && !(link.goes_to === "deals" && s.hasPromo === false));
  const buttons = s.buttons ?? [];
  const phone = restaurant.phone ?? "";

  const logo = (
    <a href={home || "#"} className="flex shrink-0 items-center gap-2.5">
      <Logo restaurant={restaurant} className="h-10 w-10 rounded-full" style={{ background: c.primary, color: onPrimary }} />
      <span className="text-xl font-bold leading-none" style={heading}>{restaurant.name}</span>
    </a>
  );
  const nav = (
    <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
      {links.map((link, index) => (
        <a key={index} href={hrefFor(link.goes_to, home, phone)} className="hover:opacity-60"><T field={`link${index}`}>{link.label}</T></a>
      ))}
    </nav>
  );
  const burger = (
    <button type="button" data-texture-disabled onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open} className="flex h-10 w-10 items-center justify-center lg:hidden cursor-pointer">
      {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
    </button>
  );
  const right = (
    <div className="flex items-center gap-2">
      {s.search && <SearchBox line={t.line} />}
      <span className="hidden items-center gap-2 sm:flex">
        {buttons.map((button, index) => <Action key={index} button={button} on={name} shape={s.buttonShape} field={`headerButton${index}`} phone={phone} small />)}
      </span>
      <CartControl kind={s.cart} on={name} shape={s.buttonShape} />
    </div>
  );

  return (
    <header className={`${s.sticky === false ? "relative" : "sticky top-0"} z-40 w-full`} style={{ background: t.bg, color: t.fg, fontFamily: bodyFont }}>
      {s.announcementText && (
        <p className="px-4 py-1.5 text-center text-xs font-semibold" style={{ background: c.accent, color: onAccent }}>
          <T field="announcementText">{s.announcementText}</T>
        </p>
      )}
      {s.layout === "logo-center" ? (
        <div className={`${wrap} grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3`}>
          <div className="flex items-center gap-6">{burger}{nav}</div>
          {logo}
          <div className="flex justify-end">{right}</div>
        </div>
      ) : s.layout === "stacked" ? (
        <div className={`${wrap} py-3`}>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4"><div>{burger}</div>{logo}<div className="flex justify-end">{right}</div></div>
          <div className="mt-3 hidden justify-center border-t pt-3 lg:flex" style={{ borderColor: t.line }}>{nav}</div>
        </div>
      ) : (
        <div className={`${wrap} flex items-center gap-4 py-3`}>{burger}{logo}{nav}<div className="ml-auto">{right}</div></div>
      )}
      {open && (
        <div className="space-y-4 border-t px-4 py-4 lg:hidden" style={{ borderColor: t.line }}>
          {s.search && <SearchBox line={t.line} mobile />}
          <div className="flex flex-col gap-3 text-base font-semibold">
            {links.map((link, index) => <a key={index} href={hrefFor(link.goes_to, home, phone)} onClick={() => setOpen(false)}>{link.label}</a>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {buttons.map((button, index) => <Action key={index} button={button} on={name} shape={s.buttonShape} field={`headerButton${index}`} phone={phone} small />)}
          </div>
        </div>
      )}
    </header>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero({ settings, restaurant, products }: Props) {
  const s = (settings ?? {}) as {
    layout?: string; background?: string; imageShape?: string; align?: string; badge?: string; title?: string; subtitle?: string;
    buttons?: Btn[]; showRating?: boolean; density?: string; buttonShape?: string; image?: string;
  };
  const photoBackground = s.background === "photo";
  const name: Tone = photoBackground ? "dark" : ((s.background as Tone) ?? "brand");
  const t = photoBackground ? { ...TONES.dark, bg: "transparent", fg: "#fff", mute: "rgba(255,255,255,.8)", line: "rgba(255,255,255,.4)" } : tone(s.background, "brand");
  const photo = s.image || products.find((p) => p.image && p.available !== false)?.image;
  const compact = s.layout === "compact";
  const centered = s.layout === "centered" || s.align === "center";
  const hasImage = !compact && s.imageShape !== "none" && !photoBackground;
  const shape = s.imageShape === "arch" ? "rounded-t-full rounded-b-3xl aspect-[4/5]" : s.imageShape === "circle" ? "rounded-full aspect-square border-8" : "rounded-3xl aspect-[4/3]";

  return (
    <section className="relative overflow-hidden" style={{ background: photoBackground ? "#111" : t.bg, color: t.fg, fontFamily: bodyFont }}>
      {photoBackground && (
        <>
          <Photo eager edit="image" src={photo} alt="" sizes="100vw" />
          <div className="absolute inset-0 bg-black/55" aria-hidden="true" />
        </>
      )}
      <div className={`${wrap} relative grid items-center gap-10 ${compact ? "py-8" : pad(s.density)} ${hasImage && !centered ? "lg:grid-cols-2" : ""}`}>
        <div className={centered ? "mx-auto max-w-3xl text-center" : ""}>
          {s.badge && (
            <p className="mb-4 inline-block px-3 py-1 text-xs font-bold uppercase tracking-wide" style={{ background: t.fg, color: photoBackground ? "#111" : TONES[name].bg, borderRadius: radius(s.buttonShape) }}>
              <T field="badge">{s.badge}</T>
            </p>
          )}
          <h1 className={`${compact ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl lg:text-7xl"} leading-[1.02]`} style={heading}><T field="title">{s.title ?? restaurant.tagline}</T></h1>
          <p className={`mt-4 max-w-xl text-lg ${centered ? "mx-auto" : ""}`} style={{ color: t.mute }}><T field="subtitle">{s.subtitle ?? restaurant.description}</T></p>
          <div className={`mt-7 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
            {(s.buttons ?? []).map((button, index) => (
              <Action key={index} button={button} on={name} shape={s.buttonShape} field={`heroButton${index}`} phone={restaurant.phone ?? ""} />
            ))}
          </div>
          {s.showRating && (
            <p className="mt-6 flex items-center gap-1.5 text-sm font-semibold" style={{ justifyContent: centered ? "center" : undefined }}>
              <Star className="h-4 w-4 fill-current" /> {restaurant.rating} · {restaurant.reviewCount}+ reviews · {restaurant.deliveryTime}
            </p>
          )}
        </div>
        {hasImage && (
          <div className={`relative mx-auto w-full ${centered ? "max-w-2xl" : "max-w-xl"} overflow-hidden ${shape}`} style={{ borderColor: t.fg }}>
            <Photo eager edit="image" src={photo} alt={restaurant.name} sizes="(max-width: 1024px) 100vw, 50vw" />
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Categories ───────────────────────────────────────────────────────────────

function Categories({ settings, categories }: Props) {
  const s = (settings ?? {}) as { style?: string; title?: string; density?: string };
  if (s.style === "none" || categories.length === 0) return null;
  return (
    <section id="categories-section" className="scroll-mt-24" style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className={`${wrap} ${pad(s.density)}`}>
        <h2 className="text-3xl" style={heading}><T field="title">{s.title ?? "Categories"}</T></h2>
        {s.style === "pills" ? (
          <div className="mt-5 flex flex-wrap gap-2.5">
            {categories.map((category) => (
              <button key={category.id} type="button" data-texture-disabled onClick={() => scrollTo(categoryAnchor(category))} className="rounded-full border px-5 py-2 text-sm font-bold cursor-pointer hover:opacity-70" style={{ borderColor: c.border, background: c.card }}>
                {category.name}
              </button>
            ))}
          </div>
        ) : s.style === "cards" ? (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((category) => (
              <button key={category.id} type="button" data-texture-disabled onClick={() => scrollTo(categoryAnchor(category))} className="group relative aspect-[4/3] overflow-hidden rounded-2xl text-left cursor-pointer">
                <Photo src={category.image} fallbacks={category.fallbackImages} alt={category.name} sizes="(max-width: 768px) 50vw, 25vw" className="transition-transform group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
                <span className="absolute bottom-3 left-4 text-lg font-bold text-white" style={heading}>{category.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-6 flex gap-6 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button key={category.id} type="button" data-texture-disabled onClick={() => scrollTo(categoryAnchor(category))} className="group w-24 shrink-0 text-center cursor-pointer">
                <span className="relative mx-auto block h-24 w-24 overflow-hidden rounded-full border-2 transition-transform group-hover:scale-105" style={{ borderColor: c.primary }}>
                  <Photo src={category.image} fallbacks={category.fallbackImages} alt={category.name} sizes="96px" />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight">{category.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Menu ─────────────────────────────────────────────────────────────────────

const COLUMNS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4" };

function Dish({ product, currency, cards, addButton, shape }: { product: ProductData; currency: string; cards: string; addButton: string; shape: unknown }) {
  const dish = useDish(product, currency);
  const round = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
  const plus = (extra = "") => (
    <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} aria-label={`Add ${product.name}`} className={`${round} ${extra}`} style={{ background: c.button, color: c.onButton }}>
      {dish.added ? "✓" : <Plus className="h-4 w-4" />}
    </button>
  );
  const wide = (
    <button type="button" data-texture-disabled onClick={dish.add} disabled={dish.soldOut} className="mt-3 w-full py-2.5 text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-40" style={{ background: c.button, color: c.onButton, borderRadius: radius(shape) }}>
      {dish.soldOut ? "Sold out" : dish.added ? "Added ✓" : "Add to order"}
    </button>
  );
  const price = (
    <span className="font-bold" style={{ color: c.primary }}>
      {dish.price}
      {dish.originalPrice && <s className="ml-2 text-xs font-normal opacity-50">{dish.originalPrice}</s>}
    </span>
  );
  const badge = product.badge && <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: c.primary, color: onPrimary }}>{product.badge}</span>;
  const dim = dish.soldOut ? "opacity-50" : "cursor-pointer";

  if (cards === "overlay") {
    return (
      <article onClick={dish.open} className={`relative aspect-[4/5] overflow-hidden rounded-2xl ${dim}`}>
        <Photo src={product.image} alt={product.name} sizes="(max-width: 768px) 50vw, 25vw" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden="true" />
        {badge}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
          <div className="min-w-0"><h4 className="truncate text-lg font-bold leading-tight" style={heading}>{product.name}</h4><p className="text-sm font-semibold">{dish.price}</p></div>
          {plus()}
        </div>
      </article>
    );
  }
  if (cards === "row") {
    return (
      <article onClick={dish.open} className={`flex items-center gap-4 rounded-2xl border p-3 ${dim}`} style={{ background: c.card, borderColor: c.border }}>
        <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl"><Photo src={product.image} alt={product.name} sizes="96px" /></span>
        <div className="min-w-0 flex-1">
          <h4 className="font-bold leading-tight" style={heading}>{product.name}</h4>
          <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: c.muted }}>{product.description}</p>
          <div className="mt-2">{price}</div>
        </div>
        {plus()}
      </article>
    );
  }
  const framed = cards === "framed";
  return (
    <article onClick={dish.open} className={`flex flex-col ${framed ? "overflow-hidden rounded-2xl border" : ""} ${dim}`} style={framed ? { background: c.card, borderColor: c.border } : undefined}>
      <div className={`relative ${framed ? "aspect-[4/3]" : "aspect-square rounded-2xl overflow-hidden"}`}>
        <Photo src={product.image} alt={product.name} sizes="(max-width: 768px) 50vw, 25vw" />
        {badge}
      </div>
      <div className={`flex flex-1 flex-col ${framed ? "p-4" : "pt-3"}`}>
        <h4 className="font-bold leading-tight" style={heading}>{product.name}</h4>
        <p className="mt-1 line-clamp-2 text-xs" style={{ color: c.muted }}>{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-3">{price}{addButton === "icon" && plus()}</div>
        {addButton !== "icon" && wide}
      </div>
    </article>
  );
}

function Menu({ settings, products, categories, restaurant }: Props) {
  const s = (settings ?? {}) as { columns?: number; cards?: string; addButton?: string; title?: string; subtitle?: string; orderButton?: string; density?: string; buttonShape?: string };
  const [query, setQuery] = useState("");
  useEffect(() => {
    const listen = (event: Event) => setQuery(String((event as CustomEvent).detail ?? "").toLowerCase());
    window.addEventListener("plato:search", listen);
    return () => window.removeEventListener("plato:search", listen);
  }, []);

  const shown = query ? products.filter((p) => `${p.name} ${p.description} ${p.categoryName ?? ""}`.toLowerCase().includes(query)) : products;
  const groups = groupMenu(shown, categories);
  const cards = s.cards ?? "framed";
  const grid = cards === "row" ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : COLUMNS[s.columns ?? 4] ?? COLUMNS[4];

  return (
    <section id="menu-section" className={`scroll-mt-24 ${pad(s.density)}`} style={{ background: c.bg, color: c.text, fontFamily: bodyFont }}>
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-4xl leading-tight" style={heading}><T field="title">{s.title ?? "Menu"}</T></h2>
            {s.subtitle && <p className="mt-1" style={{ color: c.muted }}><T field="subtitle">{s.subtitle}</T></p>}
          </div>
          {s.orderButton && (
            <button type="button" data-texture-disabled onClick={() => groups[0] && scrollTo(categoryAnchor(groups[0].category))} className="px-6 py-3 text-sm font-bold uppercase cursor-pointer" style={{ background: c.button, color: c.onButton, borderRadius: radius(s.buttonShape) }}>
              <T field="orderButton">{s.orderButton}</T>
            </button>
          )}
        </div>
        {query && <p className="mt-4 text-sm" style={{ color: c.muted }}>{groups.length ? `Showing dishes for “${query}”` : `No dishes match “${query}”`}</p>}
        {groups.map(({ category, items }) => (
          <div key={category.id} id={categoryAnchor(category)} className="scroll-mt-28 pt-10">
            <h3 className="mb-5 text-2xl" style={heading}>{category.name}</h3>
            <div className={`grid gap-4 sm:gap-6 ${grid}`}>
              {items.map((product) => <Dish key={product.id} product={product} currency={restaurant.currency} cards={cards} addButton={s.addButton ?? "icon"} shape={s.buttonShape} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Promo and footer ─────────────────────────────────────────────────────────

function Promo({ settings, products }: Props) {
  const s = (settings ?? {}) as { style?: string; background?: string; headline?: string; text?: string; code?: string; button?: string; density?: string; buttonShape?: string };
  if (s.style === "none") return null;
  const name = (s.background as Tone) ?? "brand";
  const t = tone(s.background, "brand");
  const photo = products.filter((p) => p.image)[1]?.image ?? products.find((p) => p.image)?.image;
  const body = (
    <div className={`${s.style === "split" ? "px-6 sm:px-12" : "text-center"} ${pad(s.density)}`}>
      <h2 className="text-4xl leading-tight sm:text-5xl" style={heading}><T field="headline">{s.headline ?? "Today's deal"}</T></h2>
      <p className={`mt-3 max-w-xl ${s.style === "split" ? "" : "mx-auto"}`} style={{ color: t.mute }}><T field="text">{s.text ?? ""}</T></p>
      {s.code && <p className="mt-5 inline-block border-2 border-dashed px-5 py-2 text-2xl font-bold tracking-widest" style={{ ...heading, borderColor: t.fg }}><T field="code">{s.code}</T></p>}
      {s.button && (
        <p className="mt-5">
          <a href="#menu-section" className="inline-flex px-6 py-3 text-sm font-bold" style={{ ...buttonLook("solid", name), borderRadius: radius(s.buttonShape) }}><T field="button">{s.button}</T></a>
        </p>
      )}
    </div>
  );
  return (
    <section id="promo-section" className="scroll-mt-24" style={{ background: t.bg, color: t.fg, fontFamily: bodyFont }}>
      {s.style === "split" ? (
        <div className="grid items-center lg:grid-cols-2">
          <div className="relative min-h-64 self-stretch"><Photo edit="bannerImage" src={photo} alt="" sizes="(max-width: 1024px) 100vw, 50vw" /></div>
          {body}
        </div>
      ) : (
        <div className={wrap}>{body}</div>
      )}
    </section>
  );
}

function Footer({ settings, restaurant }: Props) {
  const s = (settings ?? {}) as { tone?: string; layout?: string; caption?: string };
  const t = tone(s.tone, "dark");
  const info = [addressLine(restaurant), restaurant.phone, restaurant.email].filter(Boolean);
  return (
    <footer id="footer-section" style={{ background: t.bg, color: t.fg, fontFamily: bodyFont }}>
      {s.layout === "simple" ? (
        <div className={`${wrap} py-10 text-center`}>
          <p className="text-2xl font-bold" style={heading}>{restaurant.name}</p>
          <p className="mt-2 text-sm" style={{ color: t.mute }}><T field="caption">{s.caption ?? ""}</T></p>
          <p className="mt-4 text-sm" style={{ color: t.mute }}>{info.join(" · ")}</p>
        </div>
      ) : (
        <div className={`${wrap} grid gap-8 py-12 md:grid-cols-3`}>
          <div><p className="text-2xl font-bold" style={heading}>{restaurant.name}</p><p className="mt-2 text-sm" style={{ color: t.mute }}><T field="caption">{s.caption ?? ""}</T></p></div>
          <div className="space-y-1 text-sm" style={{ color: t.mute }}><p className="font-bold" style={{ color: t.fg }}>Opening hours</p><p>Mon–Fri: {restaurant.hours?.weekdays}</p><p>Sat–Sun: {restaurant.hours?.weekends}</p></div>
          <div className="space-y-1 text-sm" style={{ color: t.mute }}><p className="font-bold" style={{ color: t.fg }}>Find us</p>{info.map((line) => <p key={line}>{line}</p>)}</div>
        </div>
      )}
      <p className="border-t py-4 text-center text-xs" style={{ borderColor: t.line, color: t.mute }}>© {new Date().getFullYear()} {restaurant.name}</p>
    </footer>
  );
}

export const flex = { navbar: Navbar, hero: Hero, categories: Categories, "product-grid": Menu, promo: Promo, footer: Footer, ...pageSections.classic };

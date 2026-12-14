"use client";

/** What every full design needs: theme colours, cart behaviour, menu grouping and small pieces. */
import React, { useContext, useState } from "react";
import { ShoppingBag } from "lucide-react";
import MediaImage from "@/components/ui/MediaImage";
import { imageUrl } from "@/lib/media/url";
import { formatPrice as fallbackPrice } from "@/lib/theme/resolveData";
import type { CategoryData, ProductData, RestaurantData } from "@/lib/theme/types";
import { useRouter } from "next/navigation";
import { useStoreSafe } from "@/storefront/context/StoreContext";
import { InlineEdit, useImageEdit } from "@/storefront/EditableText";
import { useHomePrefix, useStoreHref } from "@/storefront/PageContext";

/** Theme colours as CSS values, so the editor's colour pickers reach every design. */
export const c = {
  bg: "var(--theme-color-background)",
  surface: "var(--theme-color-surface)",
  card: "var(--theme-color-card)",
  text: "var(--theme-color-text)",
  muted: "var(--theme-color-muted-text)",
  border: "var(--theme-color-border)",
  primary: "var(--theme-color-primary)",
  secondary: "var(--theme-color-secondary)",
  accent: "var(--theme-color-accent)",
  button: "var(--theme-color-button)",
  onButton: "var(--theme-color-button-text)",
};

export const headingFont = "var(--theme-font-heading)";
export const bodyFont = "var(--theme-font-family)";

export function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export const categoryAnchor = (category: CategoryData) => `category-${category.id || category.slug}`;

/** Dishes under their category, in menu order; anything left over goes last. */
export function groupMenu(products: ProductData[], categories: CategoryData[]) {
  const used = new Set<string>();
  const groups = categories.map((category) => {
    const items = products.filter((p) => p.categoryId === category.id || p.categoryName === category.name);
    items.forEach((p) => used.add(p.id));
    return { category, items };
  });
  const rest = products.filter((p) => !used.has(p.id));
  if (rest.length) groups.push({ category: { id: "more", slug: "more", name: "More", description: "" }, items: rest });
  return groups.filter((group) => group.items.length);
}

/** Adding to the cart and opening a dish's page, the same in every design. */
export function useDish(product: ProductData, currency: string) {
  const store = useStoreSafe();
  const router = useRouter();
  const href = useStoreHref();
  // In the theme editor's preview a click selects text instead of leaving the page.
  const inEditor = useContext(InlineEdit) !== null;
  const [added, setAdded] = useState(false);
  const soldOut = product.available === false;
  const format = (amount: number) => (store ? store.formatPrice(amount) : fallbackPrice(amount, currency));

  return {
    soldOut,
    added,
    price: format(product.price),
    originalPrice: product.originalPrice === undefined ? null : format(product.originalPrice),
    open: () => !soldOut && !inEditor && router.push(href(`/product/${product.id}`)),
    add: (event: React.MouseEvent) => {
      event.stopPropagation();
      if (soldOut || !store) return;
      store.addToCart({
        productId: product.id,
        name: product.name,
        description: product.description,
        image: product.image,
        price: product.price,
        quantity: 1,
        selectedAddOns: [],
        totalPrice: product.price,
      });
      store.setCartOpen(true);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    },
    /** Kept so the designs need no change: the dish now opens as its own page. */
    modal: null as React.ReactNode,
  };
}

/** Fills its box. `eager` is for the picture at the top of the page; a dead link shows the placeholder. */
export function Photo({ src, fallbacks, alt, className = "", sizes, eager, edit }: { src?: string; /** Tried in order when `src` (then each earlier one) fails to load. */ fallbacks?: string[]; alt: string; className?: string; sizes: string; eager?: boolean; /** The setting this picture comes from, so the theme editor can swap it. */ edit?: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const editable = useImageEdit(edit);
  const shown = [src, ...(fallbacks ?? [])].find((url) => url && !failed.includes(url)) ?? "/placeholder.svg";
  return (
    <MediaImage
      src={shown}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      onError={() => shown !== "/placeholder.svg" && setFailed((list) => [...list, shown])}
      className={`object-cover ${className}`}
      {...editable}
    />
  );
}

export function Logo({ restaurant, className, style }: { restaurant: RestaurantData; className: string; style?: React.CSSProperties }) {
  const isImage = /^(data:|https?:|\/)/.test(restaurant.logo || "");
  return isImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl(restaurant.logo, 200)} alt={restaurant.name} className={`object-contain ${className}`} />
  ) : (
    <span className={`flex items-center justify-center font-black ${className}`} style={style}>
      {restaurant.name?.[0] ?? "P"}
    </span>
  );
}

export function CartButton({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const store = useStoreSafe();
  if (!store) return null;
  const count = store.cartItems.reduce((total, item) => total + item.quantity, 0);

  return (
    <button
      type="button"
      data-texture-disabled
      onClick={() => store.setCartOpen(true)}
      aria-label={`Open cart, ${count} items`}
      className={`relative flex shrink-0 items-center justify-center cursor-pointer ${className}`}
      style={style}
    >
      <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
      {count > 0 && (
        <span
          className="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-black"
          style={{ background: c.text, color: c.bg }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function addressLine(restaurant: RestaurantData) {
  return [restaurant.address?.street, restaurant.address?.city].filter(Boolean).join(", ");
}

export interface NavbarSettings {
  showAnnouncement?: boolean;
  announcementText?: string;
  ctaText?: string;
  categoriesLink?: string;
  menuLink?: string;
  offersLink?: string;
  infoLink?: string;
}

export function navLinks(s: NavbarSettings, home = "") {
  return [
    { field: "categoriesLink", href: `${home}#categories-section`, label: s.categoriesLink ?? "Categories" },
    { field: "menuLink", href: `${home}#menu-section`, label: s.menuLink ?? "Menu" },
    { field: "offersLink", href: `${home}#promo-section`, label: s.offersLink ?? "Offers" },
    { field: "infoLink", href: `${home}#footer-section`, label: s.infoLink ?? "Visit" },
  ];
}

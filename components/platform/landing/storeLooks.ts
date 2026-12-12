import type React from "react";

/**
 * The four full store designs an owner can pick in the dashboard, as the landing page's phones draw them.
 * Colours, fonts and shapes come from each design's own theme (storefront/themes/<id>, storefront/designs/<design>.tsx).
 */
export type DesignId = "crunch" | "bloom" | "maison" | "street";

export interface Look {
  id: DesignId;
  themeId: string;
  name: string;
  description: string;
  c: {
    primary: string;
    onPrimary: string;
    ink: string;
    bg: string;
    surface: string;
    card: string;
    muted: string;
    border: string;
    accent: string;
    price: string;
  };
  /** Headings. */
  head: React.CSSProperties;
  /** Body text. */
  body: React.CSSProperties;
  /** A card or panel. */
  card: React.CSSProperties;
  /** The main action button. */
  button: React.CSSProperties;
  /** A second, darker button. */
  button2: React.CSSProperties;
  /** Corner rounding of photos inside cards. */
  photoRadius: number;
  promo: { code: string; off: number };
  heroImage: string;
}

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=640&q=70`;

const oswald: React.CSSProperties = { fontFamily: "var(--font-oswald), Impact, sans-serif", textTransform: "uppercase", fontWeight: 700 };
const fraunces: React.CSSProperties = { fontFamily: "var(--font-fraunces), Georgia, serif", fontWeight: 600 };
const cormorant: React.CSSProperties = { fontFamily: "var(--font-cormorant), Georgia, serif", fontWeight: 500 };
const archivo: React.CSSProperties = { fontFamily: "var(--font-archivo), Impact, sans-serif", textTransform: "uppercase", fontWeight: 400 };

export const outlined = (background: string, shadow = 3, ink = "#141414"): React.CSSProperties => ({
  background,
  border: `2.5px solid ${ink}`,
  boxShadow: shadow ? `${shadow}px ${shadow}px 0 ${ink}` : undefined,
});

export const LOOKS: Record<DesignId, Look> = {
  crunch: {
    id: "crunch",
    themeId: "crunch-counter",
    name: "Crunch Counter",
    description: "A quick-service chain look: bold colour blocks, stripes, a category strip and big order buttons.",
    c: { primary: "#D5141B", onPrimary: "#FFFFFF", ink: "#171110", bg: "#FFFFFF", surface: "#F7F1E8", card: "#FFFFFF", muted: "#6E625C", border: "#ECE3D8", accent: "#FFB81C", price: "#D5141B" },
    head: oswald,
    body: {},
    card: { background: "#FFFFFF", border: "2px solid #ECE3D8", borderRadius: 16 },
    button: { ...oswald, background: "#D5141B", color: "#FFFFFF", borderRadius: 9999 },
    button2: { ...oswald, background: "#171110", color: "#FFFFFF", borderRadius: 9999 },
    photoRadius: 12,
    promo: { code: "CRUNCH20", off: 360 },
    heroImage: "/double-cheeseburger.png",
  },
  bloom: {
    id: "bloom",
    themeId: "daily-bloom",
    name: "Daily Bloom",
    description: "A calm café look: floating navigation, an arched photo and a bento-style menu.",
    c: { primary: "#3F6B4E", onPrimary: "#FFFFFF", ink: "#1F2A22", bg: "#F4F5EE", surface: "#E4EBDC", card: "#FFFFFF", muted: "#667066", border: "#E0E5D8", accent: "#F0B08A", price: "#3F6B4E" },
    head: fraunces,
    body: {},
    card: { background: "#FFFFFF", border: "1px solid #E0E5D8", borderRadius: 22, boxShadow: "0 6px 16px -10px rgba(31,42,34,0.25)" },
    button: { background: "#3F6B4E", color: "#FFFFFF", borderRadius: 9999, fontWeight: 600, boxShadow: "0 10px 24px -10px rgba(63,107,78,0.8)" },
    button2: { background: "#223329", color: "#FFFFFF", borderRadius: 9999, fontWeight: 600 },
    photoRadius: 16,
    promo: { code: "BLOOM", off: 180 },
    heroImage: photo("1555396273-367ea4eb4db5"),
  },
  maison: {
    id: "maison",
    themeId: "maison-table",
    name: "Maison Table",
    description: "Fine dining like a magazine: a full-width photograph, centred type and a printed menu.",
    c: { primary: "#8C6A38", onPrimary: "#F5F0E6", ink: "#2A241C", bg: "#F5F0E6", surface: "#ECE4D4", card: "#FBF8F2", muted: "#7A6F60", border: "#DDD2BD", accent: "#8C6A38", price: "#2A241C" },
    head: cormorant,
    body: {},
    card: { background: "#FBF8F2", border: "1px solid #DDD2BD", borderRadius: 0 },
    button: { background: "#2A241C", color: "#F5F0E6", borderRadius: 0, textTransform: "uppercase", letterSpacing: "0.24em", fontWeight: 600 },
    button2: { background: "#2A241C", color: "#F5F0E6", borderRadius: 0, textTransform: "uppercase", letterSpacing: "0.24em", fontWeight: 600 },
    photoRadius: 0,
    promo: { code: "MAISON", off: 180 },
    heroImage: photo("1550966871-3ed3cdb5ed0c"),
  },
  street: {
    id: "street",
    themeId: "street-pop",
    name: "Street Pop",
    description: "A loud street-food stall: running ticker, thick outlines, hard shadows and stickers.",
    c: { primary: "#FF4D7E", onPrimary: "#141414", ink: "#141414", bg: "#FFF6DE", surface: "#FFD23F", card: "#FFFFFF", muted: "#55504A", border: "#141414", accent: "#3DDC97", price: "#141414" },
    head: archivo,
    body: { fontFamily: "var(--font-grotesk), system-ui, sans-serif" },
    card: { ...outlined("#FFFFFF"), borderRadius: 14 },
    button: { ...archivo, ...outlined("#FF4D7E"), color: "#141414", borderRadius: 12 },
    button2: { ...archivo, ...outlined("#3DDC97"), color: "#141414", borderRadius: 12 },
    photoRadius: 10,
    promo: { code: "POPTWO", off: 300 },
    heroImage: "/spicy-chicken-burger.png",
  },
};

export const LOOK_ORDER: DesignId[] = ["crunch", "bloom", "maison", "street"];

export const isDesignId = (value: unknown): value is DesignId => typeof value === "string" && value in LOOKS;

/** Asks the phones in the "For your customers" section to show a design. */
const PREVIEW_EVENT = "plato:preview-design";
/** Where a "Preview" link lands: the design switcher, just above the phones. */
export const PREVIEW_ANCHOR = "store-preview";

export function previewDesign(id: DesignId) {
  window.dispatchEvent(new CustomEvent<DesignId>(PREVIEW_EVENT, { detail: id }));
}

export function onPreviewDesign(handler: (id: DesignId) => void) {
  const listener = (event: Event) => {
    const id = (event as CustomEvent<unknown>).detail;
    if (isDesignId(id)) handler(id);
  };
  window.addEventListener(PREVIEW_EVENT, listener);
  return () => window.removeEventListener(PREVIEW_EVENT, listener);
}

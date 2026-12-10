import { contrast, HEX, makeReadable, mix, readableOn } from "./color";
import type { SectionConfig, ThemeLayoutJson, ThemeTokens } from "./types";
import { HEADINGS, SHAPES, type DesignName, type ThemeIdeaJson } from "./schema";

/**
 * Turns what the AI saw in a reference image into a theme, and checks the result.
 * The AI only picks a design, colours, fonts and a few words; everything structural comes from
 * one of the built-in designs, so a generated theme always has every page.
 */

/** The built-in designs a generated theme can be based on, and the theme each one is copied from. */
export const DESIGNS = {
  crunch: "crunch-counter",
  maison: "maison-table",
  street: "street-pop",
  bloom: "daily-bloom",
} as const;

export const FONT_STACKS: Record<string, string> = {
  oswald: "var(--font-oswald), Impact, sans-serif",
  cormorant: "var(--font-cormorant), Georgia, serif",
  archivo: "var(--font-archivo), Impact, sans-serif",
  grotesk: "var(--font-grotesk), system-ui, sans-serif",
  fraunces: "var(--font-fraunces), Georgia, serif",
  system: "var(--font-geist-sans), Inter, system-ui, sans-serif",
};

/** The pages every theme must describe, and the sections each page needs. */
export const REQUIRED_PAGES: Record<string, string[]> = {
  home: ["navbar", "hero", "categories", "product-grid", "promo", "footer"],
  product: ["navbar", "product-detail", "footer"],
  checkout: ["navbar", "checkout", "footer"],
};

const COLOR_KEYS = ["background", "surface", "card", "text", "mutedText", "border", "primary", "secondary", "accent", "button", "buttonText"] as const;
type ColorKey = (typeof COLOR_KEYS)[number];

export type { DesignName } from "./schema";

/** What the AI decided, checked by the Zod schema in schema.ts, in the names the builder uses. */
export interface AiThemeIdea {
  design: DesignName;
  names: string[];
  description: string;
  bestFor: string;
  mood: string[];
  colors: Partial<Record<ColorKey, string>>;
  fonts: { heading: string; body: string };
  copy: { announcement?: string; heroBadge?: string; heroTitle?: string; heroSubtitle?: string; promoHeadline?: string };
  /** Corner style: "keep" leaves the design's own corners. */
  shape: (typeof SHAPES)[number];
  /** Heading letters: "keep" leaves the design's own. */
  headings: (typeof HEADINGS)[number];
  /** The AI's own words about the look. */
  analysis: string;
  /** Wording that was too long and shortened. The schema now refuses long wording, so this stays false. */
  trimmed: boolean;
}

/** A checked answer from the AI as the idea the builder uses. */
export function toIdea(json: ThemeIdeaJson): AiThemeIdea {
  return {
    design: json.design,
    names: json.names,
    description: json.description,
    bestFor: json.best_for,
    mood: json.mood,
    colors: json.colors,
    fonts: json.fonts,
    copy: json.copy,
    shape: json.shape,
    headings: json.headings,
    analysis: json.analysis,
    trimmed: false,
  };
}

type Colors = Record<string, string>;

/** A copy of the base design's tokens and pages, in the colours, fonts and words the AI chose. */
export function buildTheme(
  base: { tokens: ThemeTokens; layout?: ThemeLayoutJson },
  idea: AiThemeIdea,
  themeId: string
): { tokens: ThemeTokens; layout: ThemeLayoutJson } {
  const tokens = JSON.parse(JSON.stringify(base.tokens)) as ThemeTokens;
  const layout = JSON.parse(JSON.stringify(base.layout ?? { themeId, templates: {}, pages: {} })) as ThemeLayoutJson;
  const colors = tokens.colors as Colors;
  const pick = (key: ColorKey, fallback: string) => idea.colors[key] ?? fallback;

  const background = pick("background", colors.background);
  const surface = pick("surface", colors.surface ?? background);
  const card = pick("card", colors.card);
  const primary = pick("primary", colors.primary);
  const button = pick("button", primary);
  Object.assign(colors, {
    primary,
    primaryHover: primary,
    secondary: pick("secondary", colors.secondary),
    secondaryHover: pick("secondary", colors.secondary),
    button,
    buttonText: pick("buttonText", readableOn(button)),
    buttonHover: button,
    card,
    background,
    surface,
    surfaceCard: card,
    surfaceHover: surface,
    text: pick("text", colors.text),
    mutedText: pick("mutedText", colors.mutedText),
    border: pick("border", colors.border),
    accent: pick("accent", colors.accent),
    accentBg: surface,
    badge: primary,
    badgeText: readableOn(primary),
    price: primary,
  });

  Object.assign(tokens.typography, {
    fontFamily: FONT_STACKS[idea.fonts.body],
    headingFont: FONT_STACKS[idea.fonts.heading],
  });

  // Corners and heading letters are applied by the page (see globals.css), so one design can look quite different.
  tokens.style = { shape: idea.shape, headings: idea.headings };

  layout.themeId = themeId;
  const setting = (type: string, field: string, value?: string) => {
    if (!value) return;
    for (const section of layout.pages.home ?? []) if (section.type === type) section.settings = { ...section.settings, [field]: value };
  };
  setting("navbar", "announcementText", idea.copy.announcement);
  setting("hero", "badge", idea.copy.heroBadge);
  setting("hero", "title", idea.copy.heroTitle);
  setting("hero", "subtitle", idea.copy.heroSubtitle);
  setting("promo", "headline", idea.copy.promoHeadline);

  return { tokens, layout };
}

export interface ThemeCheck {
  id: string;
  label: string;
  /** "fixed": it failed and was corrected automatically. */
  status: "pass" | "fixed" | "warn";
  note?: string;
}

export interface CheckReport {
  checks: ThemeCheck[];
  passed: number;
  total: number;
}

const READABLE = 4.5;

/**
 * Tests a theme on everything a visitor will meet: all pages present, colours that can be read,
 * fonts that exist. Fixable problems (low contrast) are fixed in the returned copy.
 */
export function checkTheme(tokensIn: ThemeTokens, layoutIn: ThemeLayoutJson, trimmed = false): { tokens: ThemeTokens; layout: ThemeLayoutJson; report: CheckReport } {
  const tokens = JSON.parse(JSON.stringify(tokensIn)) as ThemeTokens;
  const layout = layoutIn;
  const colors = tokens.colors as Colors;
  const checks: ThemeCheck[] = [];
  const add = (id: string, label: string, status: ThemeCheck["status"], note?: string) => checks.push({ id, label, status, note });

  // 1-3. Every page has the sections it needs.
  const pageLabels: Record<string, string> = { home: "Home page", product: "Dish page", checkout: "Checkout page" };
  for (const [page, needed] of Object.entries(REQUIRED_PAGES)) {
    const have = new Set((layout.pages?.[page] ?? []).map((s: SectionConfig) => s.type));
    const missing = needed.filter((type) => !have.has(type));
    add(`page-${page}`, `${pageLabels[page]} has everything`, missing.length ? "warn" : "pass", missing.length ? `Missing: ${missing.join(", ")}` : undefined);
  }

  // 4. One design drives all pages.
  const variants = new Set(
    Object.values(layout.pages ?? {}).flatMap((sections) => sections.map((s) => s.settings?.variant as string | undefined).filter(Boolean))
  );
  const knownDesign = variants.size === 1 && Object.hasOwn(DESIGNS, [...variants][0] as string);
  add("design", "Every page uses the same design", knownDesign ? "pass" : "warn");

  // 5. Colours.
  const allHex = Object.values(colors).every((value) => typeof value === "string" && HEX.test(value));
  add("colours", "Colours are valid", allHex ? "pass" : "warn");

  // 6-9. Contrast, fixing what can be fixed.
  if (allHex) {
    const readable = (id: string, label: string, key: string, against: string[], ratio: number) => {
      const before = colors[key];
      if (against.every((bg) => contrast(before, colors[bg]) >= ratio)) return add(id, label, "pass");
      const fixed = makeReadable(before, against.map((bg) => colors[bg]), ratio);
      if (fixed) {
        colors[key] = fixed;
        return add(id, label, "fixed", "Adjusted so it is easy to read");
      }
      add(id, label, "warn", "Hard to read on one of the backgrounds");
    };

    readable("text", "Text is easy to read on the page", "text", ["background", "card", "surface"], READABLE);
    const buttonBefore = colors.buttonText;
    if (contrast(buttonBefore, colors.button) >= READABLE) add("buttons", "Button labels are easy to read", "pass");
    else {
      colors.buttonText = readableOn(colors.button);
      add("buttons", "Button labels are easy to read", contrast(colors.buttonText, colors.button) >= READABLE ? "fixed" : "warn", "Label colour changed");
    }
    // Quiet text may be a little softer than body text.
    const mutedBefore = colors.mutedText;
    if (contrast(mutedBefore, colors.background) >= 3.5 && contrast(mutedBefore, colors.card) >= 3.5) add("muted", "Small print can be read", "pass");
    else {
      const fixed = makeReadable(mutedBefore, [colors.background, colors.card], 3.5) ?? mix(colors.text, colors.background, 0.3);
      colors.mutedText = fixed;
      add("muted", "Small print can be read", "fixed", "Darkened or lightened a little");
    }
    add("stand-out", "Buttons stand out from the page", contrast(colors.button, colors.background) >= 1.5 ? "pass" : "warn", contrast(colors.button, colors.background) >= 1.5 ? undefined : "Button colour is close to the background");
  }

  // 10. Fonts that exist on the website.
  const typography = tokens.typography as Record<string, string>;
  const fontOk = [typography.fontFamily, typography.headingFont].every((font) => Object.values(FONT_STACKS).includes(font));
  add("fonts", "Fonts are available", fontOk ? "pass" : "warn");

  // 11. Wording length.
  add("wording", "Wording fits its space", trimmed ? "fixed" : "pass", trimmed ? "Long lines were shortened" : undefined);

  const passed = checks.filter((check) => check.status !== "warn").length;
  return { tokens, layout, report: { checks, passed, total: checks.length } };
}

import { z } from "zod";

/**
 * The exact shape the AI must answer in. The same schema is:
 *  1. turned into JSON Schema and put in the prompt, so the model knows the format;
 *  2. used to check the model's answer. Anything that does not match is sent back to the model once to fix.
 *
 * The model is the designer: it describes the page first (`thinking`), then decides the header, hero,
 * categories, menu cards, promo, footer and the order of the sections. The storefront draws whatever it decides.
 */
export const SHAPES = ["keep", "sharp", "soft", "round"] as const;
export const HEADINGS = ["keep", "upper", "normal"] as const;
export const HEADING_FONTS = ["oswald", "cormorant", "archivo", "grotesk", "fraunces", "system"] as const;
export const BODY_FONTS = ["grotesk", "system"] as const;
export const HOME_SECTIONS = ["hero", "categories", "menu", "promo"] as const;

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "must be a colour like #D5141B")
  .transform((value) => value.toUpperCase());
const words = (max: number) => z.string().trim().min(1).max(max);
/** Text that may be left empty to leave the thing out. */
const optional = (max: number) => z.string().trim().max(max);

const goesTo = z.enum(["menu", "categories", "deals", "contact", "cart", "call"]);
const button = z.object({
  label: words(18),
  goes_to: goesTo.describe("menu = scroll to the dishes, categories, deals = the promo, contact = the footer, cart = open the basket, call = phone the restaurant"),
  style: z.enum(["solid", "outline", "soft"]),
});
const tone = z.enum(["light", "surface", "dark", "brand", "accent"]);

export const themeIdeaSchema = z.object({
  thinking: words(900).describe(
    "FIRST think like the designer: describe the page from top to bottom as a visitor sees it. The header (where the logo sits, which links, how many buttons, what they say and where they go, search or not), the hero (layout, picture shape, colours), the categories, how the dishes are shown, the promo, the footer, and why. Everything below must follow what you described"
  ),
  header: z.object({
    layout: z.enum(["logo-left", "logo-center", "stacked"]).describe("logo-left: logo then links then buttons in one row. logo-center: links left, logo in the middle, buttons right. stacked: logo on top, links in a row below"),
    tone,
    sticky: z.boolean(),
    announcement: optional(48).describe("A thin bar above the header; empty text for none"),
    links: z.array(z.object({ label: words(14), goes_to: z.enum(["menu", "categories", "deals", "contact"]) })).max(5),
    search: z.boolean().describe("A search box for dishes in the header"),
    buttons: z.array(button).max(3).describe("Action buttons in the header, as many as the reference has (usually 1 to 3)"),
    cart: z.enum(["icon", "pill"]).describe("icon = a round basket icon; pill = a wide button reading Cart"),
  }),
  hero: z.object({
    layout: z.enum(["banner", "split", "centered", "compact"]).describe("banner: full-width colour or photo with text beside a large picture. split: text and a framed picture side by side. centered: text in the middle with a picture below. compact: a slim text-only strip"),
    background: z.enum(["brand", "surface", "dark", "accent", "photo"]).describe("photo = the restaurant's own food photo behind the text"),
    image_shape: z.enum(["rectangle", "arch", "circle", "none"]),
    align: z.enum(["left", "center"]),
    badge: optional(32),
    title: words(50),
    subtitle: words(100),
    buttons: z.array(button).min(1).max(2),
    show_rating: z.boolean(),
  }),
  categories: z.object({
    style: z.enum(["circles", "pills", "cards", "none"]).describe("none leaves the section out"),
    title: words(40),
  }),
  menu: z.object({
    columns: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    cards: z.enum(["framed", "flat", "overlay", "row"]).describe("framed: bordered card. flat: picture and text with no box. overlay: text on top of the picture. row: small picture beside the text"),
    add_button: z.enum(["icon", "button"]).describe("icon = a small round + ; button = a full-width Add to order button"),
    title: words(40),
    subtitle: optional(60),
    order_button: optional(18).describe("A button beside the menu title, like ORDER NOW; empty for none"),
  }),
  promo: z.object({
    style: z.enum(["band", "split", "none"]).describe("none leaves the section out"),
    background: z.enum(["brand", "surface", "dark", "accent"]),
    headline: words(44),
    text: words(100),
    code: optional(20).describe("A discount code to show; empty for none"),
    button: optional(18),
  }),
  footer: z.object({
    tone: z.enum(["dark", "light", "brand"]),
    layout: z.enum(["columns", "simple"]),
    caption: words(60),
  }),
  home_order: z.array(z.enum(HOME_SECTIONS)).length(4).refine((list) => new Set(list).size === 4, "list each of hero, categories, menu and promo exactly once").describe("The order of the home page sections between header and footer"),
  density: z.enum(["compact", "comfortable", "spacious"]),
  button_shape: z.enum(["square", "rounded", "pill"]),
  shape: z.enum(SHAPES).describe("Corner style of cards and boxes"),
  headings: z.enum(HEADINGS).describe("Letter case of headings"),
  names: z.array(words(36)).min(1).max(3).describe("Original theme names, never a brand's name"),
  description: words(140),
  best_for: words(50),
  mood: z.array(words(16)).max(4),
  colors: z.object({
    background: hex,
    surface: hex.describe("A clearly different tint from background, for bands and panels"),
    card: hex,
    text: hex.describe("Strong contrast on background, card and surface"),
    mutedText: hex.describe("Softer text, still readable"),
    border: hex,
    primary: hex.describe("The brand's signature colour"),
    secondary: hex.describe("Deep or supporting colour"),
    accent: hex.describe("Small highlight"),
    button: hex,
    buttonText: hex.describe("Strong contrast on button"),
  }),
  fonts: z.object({ heading: z.enum(HEADING_FONTS), body: z.enum(BODY_FONTS) }),
});

export type ThemeIdeaJson = z.infer<typeof themeIdeaSchema>;
export type DesignSpec = Pick<ThemeIdeaJson, "header" | "hero" | "categories" | "menu" | "promo" | "footer" | "home_order" | "density" | "button_shape">;

/** The schema as the compact JSON Schema text that goes into the prompt. */
export const themeIdeaJsonSchema = () => {
  const schema = z.toJSONSchema(themeIdeaSchema, { io: "input" }) as Record<string, unknown>;
  delete schema.$schema;
  return JSON.stringify(schema);
};

/** Reads the model's text as JSON and checks it. Returns the idea, or a list of what is wrong. */
export function checkIdea(text: string): { ok: true; idea: ThemeIdeaJson } | { ok: false; problems: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  } catch {
    return { ok: false, problems: ["The answer was not valid JSON."] };
  }
  const result = themeIdeaSchema.safeParse(raw);
  if (result.success) return { ok: true, idea: result.data };
  return { ok: false, problems: result.error.issues.slice(0, 8).map((issue) => `${issue.path.join(".") || "answer"}: ${issue.message}`) };
}

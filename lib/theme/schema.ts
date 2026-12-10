import { z } from "zod";

/**
 * The exact shape the AI must answer in. The same schema is:
 *  1. turned into JSON Schema and put in the prompt, so the model knows the format;
 *  2. used to check the model's answer. Anything that does not match is sent back to the model once to fix.
 */
export const DESIGN_NAMES = ["crunch", "maison", "street", "bloom"] as const;
export type DesignName = (typeof DESIGN_NAMES)[number];
export const SHAPES = ["keep", "sharp", "soft", "round"] as const;
export const HEADINGS = ["keep", "upper", "normal"] as const;
export const HEADING_FONTS = ["oswald", "cormorant", "archivo", "grotesk", "fraunces", "system"] as const;
export const BODY_FONTS = ["grotesk", "system"] as const;

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "must be a colour like #D5141B")
  .transform((value) => value.toUpperCase());
const words = (max: number) => z.string().trim().min(1).max(max);

export const themeIdeaSchema = z.object({
  analysis: words(420).describe("2-3 plain sentences about the look you are making and why this design fits"),
  design: z.enum(DESIGN_NAMES).describe("The layout closest to the reference"),
  shape: z.enum(SHAPES).describe("Corner style of boxes and buttons"),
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
  copy: z.object({
    announcement: words(48),
    heroBadge: words(32),
    heroTitle: words(50),
    heroSubtitle: words(100),
    promoHeadline: words(44),
  }),
});

export type ThemeIdeaJson = z.infer<typeof themeIdeaSchema>;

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

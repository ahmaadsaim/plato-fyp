import { randomBytes } from "node:crypto";
import { pool } from "@/lib/db";
import { askJson, getAiConfig, AiError, type Message } from "@/lib/ai/openai";
import { loadTheme } from "./repository";
import { buildTheme, checkTheme, DESIGNS, toIdea, type AiThemeIdea, type CheckReport } from "./generate";
import { checkIdea, themeIdeaJsonSchema } from "./schema";

/** Themes owners make, publish and share. Everything here acts only on the signed-in owner's themes. */

export class CustomThemeError extends Error {}

const MAX_IMAGE_CHARS = 2_000_000;
const DAILY_LIMIT = () => Number(process.env.AI_THEME_DAILY_LIMIT) || 20;
const MAX_OUTPUT_TOKENS = () => Number(process.env.AI_THEME_MAX_OUTPUT_TOKENS) || 1400;
const IMAGE_DETAIL = () => (process.env.AI_THEME_IMAGE_DETAIL === "low" ? "low" : "high");

/**
 * The instructions for the theme maker. The structure (pages, sections) always comes from one of four
 * built-in designs, so the AI's job is to choose well and then make that design feel like the reference.
 * The answer format is the Zod schema in schema.ts, written out as JSON Schema.
 */
const themePrompt = () => `You are a senior brand and web designer making a restaurant website theme from a reference (a picture and/or a description such as a brand name).
Answer with ONE JSON object that matches this JSON Schema exactly (every field required, no extra fields, no text outside the JSON):
${themeIdeaJsonSchema()}

HOW TO CHOOSE (this is what makes the result good):
- design = the layout closest to the reference. crunch: bold fast-food or fried-chicken chains, big colour blocks, stripes, loud buttons. maison: fine dining, steakhouse, bistro, elegant serif, thin lines, lots of space. street: street food, tacos, pizza by the slice, thick black outlines, hard shadows, playful. bloom: bakery, cafe, brunch, desserts, juice, soft rounded pastel shapes.
- shape: sharp = square, serious or brutal; soft = friendly everyday; round = very rounded and playful (bakery, kids, juice). Use keep only if the design's own corners already match.
- headings: upper for bold chains and street food; normal for elegant, calm or cosy brands; keep if unsure.
- fonts: oswald or archivo = condensed bold; cormorant or fraunces = elegant serif; grotesk or system = clean modern. Pick the heading font that matches the reference's lettering.
- colors: real hex values taken from the reference's actual palette, not generic ones. primary is the signature colour. background is its main page colour (white, cream, or a dark tone if the brand is dark). surface must differ clearly from background. text must have strong contrast with background, card and surface. buttonText must read clearly on button.
- Two different references must end up with different colours, fonts, shape and wording, even if they share a design.
- copy: real, appetising, specific wording about the kind of food, in a confident brand voice. If a brand is named, take inspiration from its style, colours and mood but NEVER use its name, logo, slogans or trademarks. Names must be original.`;

const slug = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 28) || "theme";

export interface GeneratedTheme {
  themeId: string;
  names: string[];
  description: string;
  bestFor: string;
  mood: string[];
  report: CheckReport;
}

/** What a theme can be made from: a picture, words, or both. */
interface ThemeInput {
  image?: string;
  text?: string;
}

type Hooks = { onStep: (text: string) => void; onToken: (piece: string) => void };
const silent: Hooks = { onStep: () => {}, onToken: () => {} };

/** Reads a reference picture with the AI and saves the result as the owner's private draft. */
export function createThemeFromReference(user: { id: string; name: string }, image: string, note: string, hooks: Hooks = silent) {
  return createTheme(user, { image, text: note }, hooks);
}

/**
 * Makes a theme from words alone, such as "a theme like KFC". The AI's first few sentences are
 * passed to `onToken` as they arrive; `onStep` reports the stages.
 */
export function createThemeFromBrief(user: { id: string; name: string }, brief: string, hooks: Hooks = silent) {
  return createTheme(user, { text: brief }, hooks);
}

/** The one path every theme takes: check the allowance, ask the AI (streamed), build, test and save the draft. */
async function createTheme(
  user: { id: string; name: string },
  input: ThemeInput,
  hooks: { onStep: (text: string) => void; onToken: (piece: string) => void }
): Promise<GeneratedTheme> {
  const config = getAiConfig();
  if (!config) throw new CustomThemeError("The AI is not set up yet. Add OPENAI_API_KEY and OPENAI_MODEL to the server's environment.");
  if (input.image && (!/^data:image\/(png|jpe?g|webp);base64,/.test(input.image) || input.image.length > MAX_IMAGE_CHARS)) {
    throw new CustomThemeError("Use a PNG, JPG or WebP picture under 1.5 MB.");
  }
  await assertAllowance(user.id);

  const words = (input.text ?? "").trim().slice(0, 300);
  const content: Array<Record<string, unknown>> = [];
  if (input.image) content.push({ type: "image_url", image_url: { url: input.image, detail: IMAGE_DETAIL() } });
  content.push({ type: "text", text: words ? `Make a theme: ${words}` : "Make a theme that looks like this picture." });

  const messages: Message[] = [
    { role: "system", content: themePrompt() },
    { role: "user", content },
  ];

  hooks.onStep(input.image ? "Looking at your picture" : "Reading your request");
  let promptTokens = 0;
  let completionTokens = 0;
  let idea: AiThemeIdea | null = null;
  let lastProblems: string[] = [];
  try {
    // The model answers in JSON; Zod checks it. If it does not match, the model gets the exact problems
    // once and is asked to send the whole answer again.
    for (let attempt = 0; attempt < 2 && !idea; attempt++) {
      const answer = await askJson(config, messages, MAX_OUTPUT_TOKENS());
      promptTokens += answer.promptTokens;
      completionTokens += answer.completionTokens;
      const checked = checkIdea(answer.text);
      if (checked.ok) {
        idea = toIdea(checked.idea);
        break;
      }
      lastProblems = checked.problems;
      hooks.onStep("Fixing parts of the answer");
      messages.push(
        { role: "assistant", content: answer.text },
        { role: "user", content: `That did not match the schema:\n- ${checked.problems.join("\n- ")}\nSend the complete corrected JSON object again.` }
      );
    }
    await pool.query(
      "INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, $5, 'theme')",
      [user.id, config.model, promptTokens, completionTokens, Boolean(idea)]
    );
  } catch (error) {
    // A failed call still counts, so retrying in a loop cannot run up a bill.
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'theme')", [user.id, config.model]).catch(() => {});
    if (error instanceof AiError) throw new CustomThemeError(error.message);
    throw error;
  }
  if (!idea) {
    console.error("[theme] the model's answer did not match the schema:", lastProblems.join("; "));
    throw new CustomThemeError("The AI's answer did not match the theme format, even after a second try. Please try again.");
  }

  // The model's own words about the look, shown to the owner while the pages are built.
  hooks.onToken(idea.analysis);
  hooks.onStep("Building the home, dish and checkout pages");
  hooks.onStep("Testing every page");
  return saveDraft(user, idea);
}

/** Builds a theme from the AI's idea, checks it on every page and saves it as the owner's private draft. */
async function saveDraft(user: { id: string; name: string }, idea: AiThemeIdea): Promise<GeneratedTheme> {
  const base = await loadTheme(DESIGNS[idea.design]);
  const themeId = `${slug(idea.names[0])}-${randomBytes(2).toString("hex")}`;
  const built = buildTheme(base, idea, themeId);
  const { tokens, layout, report } = checkTheme(built.tokens, built.layout, idea.trimmed);

  await pool.query("DELETE FROM themes WHERE created_by = $1 AND status = 'draft' AND created_at < now() - interval '1 day'", [user.id]);
  await pool.query(
    `INSERT INTO themes
       (id, name, description, category, tags, tokens, layout, sort_order,
        created_by, creator_name, visibility, origin, status, best_for, check_report)
     VALUES ($1, $2, $3, 'Custom', $4, $5, $6, 1000, $7, $8, 'private', 'ai', 'draft', $9, $10)`,
    [
      themeId,
      idea.names[0],
      idea.description,
      ["Custom", "Full design", ...idea.mood],
      JSON.stringify(tokens),
      JSON.stringify(layout),
      user.id,
      user.name,
      idea.bestFor,
      JSON.stringify(report),
    ]
  );

  return { themeId, names: idea.names, description: idea.description, bestFor: idea.bestFor, mood: idea.mood, report };
}

async function assertAllowance(userId: string) {
  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'theme' AND created_at > now() - interval '24 hours'",
    [userId]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) {
    throw new CustomThemeError(`You have made ${DAILY_LIMIT()} themes with the AI today. Try again tomorrow.`);
  }
}

/** Names a draft, picks who can see it and makes it a real theme on the owner's list. */
export async function publishTheme(
  userId: string,
  themeId: string,
  input: { name: string; description: string; visibility: "public" | "private" }
) {
  const name = input.name.replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 40) throw new CustomThemeError("Give the theme a name of 2 to 40 letters.");
  if (input.visibility !== "public" && input.visibility !== "private") throw new CustomThemeError("Choose public or private.");

  const taken = await pool.query("SELECT 1 FROM themes WHERE lower(name) = lower($1) AND visibility = 'public' AND status = 'ready' AND id <> $2", [name, themeId]);
  if (input.visibility === "public" && taken.rowCount) throw new CustomThemeError("A public theme already has that name. Pick another.");

  const updated = await pool.query(
    `UPDATE themes SET name = $3, description = $4, visibility = $5, status = 'ready',
            published_at = CASE WHEN $5 = 'public' THEN now() END
     WHERE id = $1 AND created_by = $2 AND status = 'draft' RETURNING id`,
    [themeId, userId, name, input.description.trim().slice(0, 160), input.visibility]
  );
  if (!updated.rowCount) throw new CustomThemeError("That theme could not be found. Make it again.");
  await rememberTheme(userId, themeId);
}

export async function discardDraft(userId: string, themeId: string) {
  await pool.query("DELETE FROM themes WHERE id = $1 AND created_by = $2 AND status = 'draft'", [themeId, userId]);
}

export async function setVisibility(userId: string, themeId: string, visibility: "public" | "private") {
  const name = await pool.query<{ name: string }>("SELECT name FROM themes WHERE id = $1 AND created_by = $2 AND status = 'ready'", [themeId, userId]);
  if (!name.rowCount) throw new CustomThemeError("Only the creator can change who sees a theme.");
  if (visibility === "public") {
    const taken = await pool.query("SELECT 1 FROM themes WHERE lower(name) = lower($1) AND visibility = 'public' AND status = 'ready' AND id <> $2", [name.rows[0].name, themeId]);
    if (taken.rowCount) throw new CustomThemeError("A public theme already has that name. Rename it first.");
  }
  await pool.query("UPDATE themes SET visibility = $3, published_at = CASE WHEN $3 = 'public' THEN COALESCE(published_at, now()) END WHERE id = $1 AND created_by = $2", [themeId, userId, visibility]);
}

/** Puts a made-by-owners theme on the owner's list (built-in ones are always there). */
export async function rememberTheme(userId: string, themeId: string) {
  await pool.query(
    "INSERT INTO user_themes (user_id, theme_id) SELECT $1, id FROM themes WHERE id = $2 AND origin <> 'platform' ON CONFLICT DO NOTHING",
    [userId, themeId]
  );
}

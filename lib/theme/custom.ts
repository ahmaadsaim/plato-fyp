import { randomBytes } from "node:crypto";
import { pool } from "@/lib/db";
import { askJson, getAiConfig, streamChat, AiError } from "@/lib/ai/openai";
import { loadTheme } from "./repository";
import { buildTheme, checkTheme, DESIGNS, parseIdea, ThemeAiError, type AiThemeIdea, type CheckReport } from "./generate";

/** Themes owners make, publish and share. Everything here acts only on the signed-in owner's themes. */

export class CustomThemeError extends Error {}

const MAX_IMAGE_CHARS = 1_400_000;
const DAILY_LIMIT = () => Number(process.env.AI_THEME_DAILY_LIMIT) || 5;
const MAX_OUTPUT_TOKENS = () => Number(process.env.AI_THEME_MAX_OUTPUT_TOKENS) || 900;

/** Short on purpose: every word here is paid for on each request. */
const SYSTEM_PROMPT = `You design restaurant website themes from a reference picture. Reply with JSON only:
{"design":"crunch|maison|street|bloom","names":[3 short names],"description":"max 120 chars","best_for":"max 40 chars","mood":[up to 4 one-word tags],"colors":{"background","surface","card","text","mutedText","border","primary","secondary","accent","button","buttonText"},"fonts":{"heading":"oswald|cormorant|archivo|grotesk|fraunces|system","body":"grotesk|system"},"copy":{"announcement":"max 40 chars","heroBadge":"max 28","heroTitle":"max 45","heroSubtitle":"max 90","promoHeadline":"max 40"}}
design: crunch = bold fast-food chain, big colour blocks; maison = elegant fine dining, serif, thin lines; street = loud street food, thick outlines; bloom = soft cafe or bakery, rounded and pastel.
colors are #RRGGBB taken from the picture. Text must contrast strongly with background and card; buttonText with button. Copy is generic (no business names).`;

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

/** Reads a reference picture with the AI and saves the result as the owner's private draft. */
export async function createThemeFromReference(
  user: { id: string; name: string },
  image: string,
  note: string
): Promise<GeneratedTheme> {
  const config = getAiConfig();
  if (!config) throw new CustomThemeError("The AI is not set up yet. Add OPENAI_API_KEY and OPENAI_MODEL to the server's environment.");
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(image) || image.length > MAX_IMAGE_CHARS) {
    throw new CustomThemeError("Use a PNG, JPG or WebP picture under 1 MB.");
  }

  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'theme' AND created_at > now() - interval '24 hours'",
    [user.id]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) {
    throw new CustomThemeError(`You have made ${DAILY_LIMIT()} themes with the AI today. Try again tomorrow.`);
  }

  let idea: AiThemeIdea;
  try {
    const answer = await askJson(
      config,
      [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            // "low" detail is billed as a flat ~85 tokens however large the picture is.
            { type: "image_url", image_url: { url: image, detail: "low" } },
            { type: "text", text: note.trim() ? `For: ${note.trim().slice(0, 200)}` : "Make a theme like this." },
          ],
        },
      ],
      MAX_OUTPUT_TOKENS()
    );
    await pool.query(
      "INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded) VALUES ($1, $2, $3, $4, TRUE)",
      [user.id, config.model, answer.promptTokens, answer.completionTokens]
    );
    idea = parseIdea(answer.text);
  } catch (error) {
    // A failed call still counts, so retrying in a loop cannot run up a bill.
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded) VALUES ($1, $2, FALSE)", [user.id, config.model]);
    if (error instanceof AiError || error instanceof ThemeAiError) throw new CustomThemeError(error.message);
    throw error;
  }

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

const BRIEF_PROMPT = SYSTEM_PROMPT.replace(
  "Reply with JSON only:",
  "First write 2 short sentences about the look you will make, in plain words. Then a line with only ### and then the JSON, with no code fences:"
).replace(
  "Copy is generic (no business names).",
  "If the user names a brand, take inspiration from its style (colours, mood, layout) but never use its name, logo or slogans. Copy is generic (no business names)."
);

/**
 * Makes a theme from words alone, such as "a theme like KFC". The AI's first few sentences are
 * passed to `onToken` as they arrive; `onStep` reports the stages.
 */
export async function createThemeFromBrief(
  user: { id: string; name: string },
  brief: string,
  hooks: { onStep: (text: string) => void; onToken: (piece: string) => void }
): Promise<GeneratedTheme> {
  const config = getAiConfig();
  if (!config) throw new CustomThemeError("The AI is not set up yet. Add OPENAI_API_KEY and OPENAI_MODEL to the server's environment.");
  await assertAllowance(user.id);

  hooks.onStep("Reading your request");
  let notesDone = false;
  let buffer = "";
  let answer;
  try {
    answer = await streamChat(
      config,
      [
        { role: "system", content: BRIEF_PROMPT },
        { role: "user", content: `Make a theme: ${brief.slice(0, 300)}` },
      ],
      MAX_OUTPUT_TOKENS() + 150,
      (piece) => {
        if (notesDone) return;
        buffer += piece;
        const marker = buffer.indexOf("#");
        if (marker === -1) {
          // Hold back a trailing "{" in case the notes were skipped.
          if (!buffer.includes("{")) hooks.onToken(piece);
          return;
        }
        // Everything before the marker has been shown; stop printing.
        notesDone = true;
        const before = buffer.slice(0, marker);
        const shown = buffer.length - piece.length;
        if (before.length > shown) hooks.onToken(before.slice(shown));
      }
    );
    await pool.query(
      "INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, TRUE, 'theme')",
      [user.id, config.model, answer.promptTokens, answer.completionTokens]
    );
  } catch (error) {
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'theme')", [user.id, config.model]).catch(() => {});
    if (error instanceof AiError) throw new CustomThemeError(error.message);
    throw error;
  }

  hooks.onStep("Building the home, dish and checkout pages");
  let idea: AiThemeIdea;
  try {
    idea = parseIdea(answer.text);
  } catch (error) {
    if (error instanceof ThemeAiError) throw new CustomThemeError(error.message);
    throw error;
  }
  hooks.onStep("Testing every page");
  return saveDraft(user, idea);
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

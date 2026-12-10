import { pool } from "@/lib/db";
import { AiError, getAiConfig, streamChat } from "./openai";

export type AssistantAction = "product" | "theme";

const DAILY_LIMIT = () => Number(process.env.AI_CHAT_DAILY_LIMIT) || 40;
const MAX_OUTPUT_TOKENS = () => Number(process.env.AI_CHAT_MAX_OUTPUT_TOKENS) || 300;

// Short on purpose: it is sent with every message.
const SYSTEM_PROMPT = `You are the helper inside Plato, a website builder for restaurants. Answer in 1-3 short, friendly sentences, plain words.
You cannot change menus or settings yet; you explain and point to the right place.
If the owner wants a new store design, tell them to describe it, for example: "make a theme like a classic burger chain".`;

/** What an answer should offer as a button, judged from the owner's words. */
export function suggestAction(message: string): AssistantAction | undefined {
  const text = message.toLowerCase();
  if (/theme|design|colou?r|look|style|font|layout/.test(text)) return "theme";
  if (/\b(add|new|item|dish|product|price|menu)\b/.test(text)) return "product";
  return undefined;
}

/** Whether a message asks for a whole new theme ("make a theme like KFC"). */
export function wantsNewTheme(message: string): boolean {
  const text = message.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  return (
    /\b(make|create|build|generate|design|give me)\b/.test(text) &&
    /\b(theme|website|site|storefront|store design|look)\b/.test(text) &&
    words >= 4
  );
}

/** Answers one message piece by piece. */
export async function streamAnswer(
  userId: string,
  storeName: string,
  history: { prompt: string; text: string }[],
  message: string,
  onToken: (piece: string) => void
): Promise<string> {
  const config = getAiConfig();
  if (!config) throw new AiError("The AI is not set up yet.");

  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'chat' AND created_at > now() - interval '24 hours'",
    [userId]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) {
    throw new AiError("You have reached today's limit for the assistant. Please try again tomorrow.");
  }

  const messages = [
    { role: "system" as const, content: `${SYSTEM_PROMPT}\nThe store is called "${storeName.slice(0, 60)}".` },
    ...history.slice(-3).flatMap((e) => [
      { role: "user" as const, content: e.prompt.slice(0, 300) },
      { role: "assistant" as const, content: e.text.slice(0, 300) },
    ]),
    { role: "user" as const, content: message.slice(0, 500) },
  ];

  try {
    const answer = await streamChat(config, messages, MAX_OUTPUT_TOKENS(), onToken);
    await pool
      .query("INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, TRUE, 'chat')", [userId, config.model, answer.promptTokens, answer.completionTokens])
      .catch((e) => console.error("[assistant] usage not saved:", e.message));
    return answer.text.trim();
  } catch (error) {
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'chat')", [userId, config.model]).catch(() => {});
    throw error;
  }
}

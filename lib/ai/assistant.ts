import { pool } from "@/lib/db";
import { AiError, askJson, getAiConfig } from "./openai";

export type AssistantAction = "product" | "theme" | "studio";
export interface AssistantAnswer {
  text: string;
  action?: AssistantAction;
}

const DAILY_LIMIT = () => Number(process.env.AI_CHAT_DAILY_LIMIT) || 40;
const MAX_OUTPUT_TOKENS = () => Number(process.env.AI_CHAT_MAX_OUTPUT_TOKENS) || 300;

// Short on purpose: it is sent with every message.
const SYSTEM_PROMPT = `You are the helper inside Plato, a website builder for restaurants. Answer in 1-3 short, friendly sentences, plain words.
You cannot change anything or read pictures yet; you explain and point to the right place.
Reply as JSON: {"reply":"...","action":"product|theme|studio|none"}
action: product = add a menu item, theme = pick or edit the store design, studio = make a theme from a reference picture, none = nothing fits.`;

/** Answers one message, with the last few exchanges as context. Returns null when the AI is not set up. */
export async function askAssistant(
  userId: string,
  storeName: string,
  history: { prompt: string; text: string }[],
  message: string
): Promise<AssistantAnswer | null> {
  const config = getAiConfig();
  if (!config) return null;

  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'chat' AND created_at > now() - interval '24 hours'",
    [userId]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) {
    return { text: "You have reached today's limit for the assistant. Please try again tomorrow." };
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
    const answer = await askJson(config, messages as never, MAX_OUTPUT_TOKENS());
    await pool.query(
      "INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, TRUE, 'chat')",
      [userId, config.model, answer.promptTokens, answer.completionTokens]
    );
    const parsed = JSON.parse(answer.text.slice(answer.text.indexOf("{"), answer.text.lastIndexOf("}") + 1)) as { reply?: unknown; action?: unknown };
    const action = ["product", "theme", "studio"].includes(String(parsed.action)) ? (parsed.action as AssistantAction) : undefined;
    const text = typeof parsed.reply === "string" ? parsed.reply.trim().slice(0, 600) : "";
    return text ? { text, action } : { text: "Sorry, I could not answer that. Please try again." };
  } catch (error) {
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'chat')", [userId, config.model]);
    if (error instanceof AiError) return { text: error.message };
    console.error("[assistant]", error);
    return { text: "Sorry, I could not answer that. Please try again." };
  }
}

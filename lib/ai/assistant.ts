import { pool } from "@/lib/db";
import { AiError, getAiConfig, streamChat, type Message } from "./openai";
import { readMenuImage } from "./menuImport";
import { runTool, TOOLS, toolSpecs, type AssistantCard, type ToolContext } from "./tools";

export type AssistantAction = "product" | "theme";

const DAILY_LIMIT = () => Number(process.env.AI_CHAT_DAILY_LIMIT) || 60;
const MAX_OUTPUT_TOKENS = () => Number(process.env.AI_CHAT_MAX_OUTPUT_TOKENS) || 500;

// Short on purpose: it is sent with every message.
const SYSTEM_PROMPT = `You are the helper inside Plato, a website builder for restaurants. Answer in plain, friendly words, short unless a list is needed.
You have tools that look up this store's real orders, sales, menu and settings. For any question about them, call the right tool first and answer ONLY from what it returns. Never invent numbers, names or orders. If a tool returns nothing, say so.
When you look up orders or sales, a card with every detail (numbers, customers, statuses, amounts, times) is shown under your answer automatically. So write ONE or TWO short sentences that sum it up (how many, what needs attention first) and do NOT list the orders again. Use plain text, at most one **bold** phrase.
Money: write the amount with the currency symbol the tool gives. Dates: say them simply ("today", "2 hours ago").
You cannot change anything yet; you explain and point to the right place (Sales, Products, Theme & Design, Integrations).
If the owner wants a new store design, tell them to describe it, for example: "make a theme like a classic burger chain", or to attach a picture with the + button.`;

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
  context: ToolContext,
  history: { prompt: string; text: string }[],
  message: string,
  hooks: { onToken: (piece: string) => void; onStep: (text: string) => void; onCard: (card: AssistantCard) => void }
): Promise<string> {
  const { userId, storeName } = context;
  const tools = toolSpecs(context);
  const limited = TOOLS.some((tool) => !context.can(tool.panel))
    ? "\nThis person is on the store's staff and can see only part of it. If no tool gives what they ask for, say their role does not include it and to ask the owner."
    : "";
  const config = getAiConfig();
  if (!config) throw new AiError("The AI is not set up yet.");

  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'chat' AND created_at > now() - interval '24 hours'",
    [userId]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) {
    throw new AiError("You have reached today's limit for the assistant. Please try again tomorrow.");
  }

  const messages: Message[] = [
    { role: "system", content: `${SYSTEM_PROMPT}\nThe store is called "${storeName.slice(0, 60)}". Now: ${new Date().toISOString()}.${limited}` },
    ...history.slice(-3).flatMap((e) => [
      { role: "user" as const, content: e.prompt.slice(0, 300) },
      { role: "assistant" as const, content: e.text.slice(0, 600) },
    ]),
    { role: "user", content: message.slice(0, 500) },
  ];

  let promptTokens = 0;
  let completionTokens = 0;
  try {
    let text = "";
    // The model may look things up a few times (orders, then the menu) before it answers.
    for (let round = 0; round < 4; round++) {
      const answer = await streamChat(config, messages, MAX_OUTPUT_TOKENS(), hooks.onToken, round < 3 && tools.length ? tools : undefined);
      promptTokens += answer.promptTokens;
      completionTokens += answer.completionTokens;
      if (!answer.toolCalls.length) {
        text = answer.text;
        break;
      }
      messages.push({
        role: "assistant",
        content: answer.text || null,
        tool_calls: answer.toolCalls.map((call) => ({ id: call.id, type: "function", function: { name: call.name, arguments: call.arguments } })),
      });
      for (const call of answer.toolCalls) {
        const { result, step, card } = await runTool(context, call.name, call.arguments);
        hooks.onStep(step);
        if (card) hooks.onCard(card);
        messages.push({ role: "tool", tool_call_id: call.id, content: result });
      }
    }
    await pool
      .query("INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, TRUE, 'chat')", [userId, config.model, promptTokens, completionTokens])
      .catch((e) => console.error("[assistant] usage not saved:", e.message));
    return text.trim();
  } catch (error) {
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'chat')", [userId, config.model]).catch(() => {});
    throw error;
  }
}

/** A photo of the menu card: read the dishes and show them on a card to confirm. Nothing is saved yet. */
export async function answerMenuPhoto(
  context: { userId: string; tenantId: string },
  image: string,
  note: string,
  hooks: { onToken: (piece: string) => void; onStep: (text: string) => void; onCard: (card: AssistantCard) => void }
) {
  const config = getAiConfig();
  if (!config) throw new AiError("The AI is not set up yet.");
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(image) || image.length > 6_000_000) throw new AiError("Use a PNG, JPG or WebP photo of the menu card.");
  const used = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM ai_theme_runs WHERE user_id = $1 AND kind = 'chat' AND created_at > now() - interval '24 hours'",
    [context.userId]
  );
  if (used.rows[0].count >= DAILY_LIMIT()) throw new AiError("You have reached today's limit for the assistant. Please try again tomorrow.");

  hooks.onStep("Reading your menu card");
  try {
    const read = await readMenuImage(config, image, note.slice(0, 300));
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, prompt_tokens, completion_tokens, succeeded, kind) VALUES ($1, $2, $3, $4, TRUE, 'chat')", [context.userId, config.model, read.promptTokens, read.completionTokens]);
    if (!read.items.length) {
      hooks.onToken(`I could not find any dishes in that picture.${read.picture ? ` What I can see: ${read.picture}` : ""} Try a sharper, straight-on photo, or attach it again as a Menu card.`);
      return;
    }
    const symbol = (await pool.query<{ s: string }>("SELECT currency_symbol AS s FROM store_settings WHERE tenant_id = $1", [context.tenantId])).rows[0]?.s ?? "";
    const categories = new Set(read.items.map((item) => item.category)).size;
    hooks.onStep(`Found ${read.items.length} dishes`);
    hooks.onCard({ type: "menu", symbol, items: read.items });
    hooks.onToken(`I found **${read.items.length} dishes** in ${categories} ${categories === 1 ? "category" : "categories"}. Check the prices, then add them to your menu.`);
  } catch (error) {
    await pool.query("INSERT INTO ai_theme_runs (user_id, model, succeeded, kind) VALUES ($1, $2, FALSE, 'chat')", [context.userId, config.model]).catch(() => {});
    throw error;
  }
}

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "@/lib/db";
import { AiError, askJson, type AiConfig, type Message } from "./openai";

/**
 * Reading a photo of a menu card. The model looks at the picture and answers in JSON; the Zod schema
 * below is shown to it as JSON Schema and checks what comes back (one repair retry), the same way the
 * theme maker works. Nothing is saved until the owner confirms on the card.
 */
const MAX_ITEMS = 80;

export const menuItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(200).describe("What the card says about the dish, or an empty string"),
  price: z.number().min(0).max(1_000_000).describe("The number printed next to the dish, without a currency symbol. If sizes have several prices, use the smallest"),
  category: z.string().trim().min(1).max(40).describe("The heading the dish is printed under on the card, such as Burgers or Drinks"),
});
export const menuSchema = z.object({
  picture: z.string().trim().max(300).optional().describe("FIRST say in one sentence what the picture shows (for example: a printed menu with three columns of burgers and prices), or that you cannot see a picture"),
  items: z.array(menuItemSchema).max(MAX_ITEMS),
});
export type MenuItemInput = z.infer<typeof menuItemSchema>;

const prompt = () => {
  const schema = z.toJSONSchema(menuSchema, { io: "input" }) as Record<string, unknown>;
  delete schema.$schema;
  return `You read photos of restaurant menu cards. List EVERY dish on the card, top to bottom and column by column, exactly as printed: the dish's own name, its short description if any, its price, and the heading it sits under.
Answer with ONE JSON object matching this JSON Schema (no text outside the JSON):
${JSON.stringify(schema)}
Rules: copy names and prices exactly, do not invent dishes or prices, skip anything that is not a dish (address, phone number, slogans). Menus are often photographed at an angle, with glare, in several columns or in a decorative style: read them anyway, even if only part is clear, and list every dish you can read. Answer {"items":[]} only when the picture truly has no dishes.`;
};

export function checkMenu(text: string): { ok: true; items: MenuItemInput[]; picture: string } | { ok: false; problems: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  } catch {
    return { ok: false, problems: ["The answer was not valid JSON."] };
  }
  const result = menuSchema.safeParse(raw);
  if (result.success) return { ok: true, items: result.data.items, picture: result.data.picture ?? "" };
  return { ok: false, problems: result.error.issues.slice(0, 8).map((i) => `${i.path.join(".") || "answer"}: ${i.message}`) };
}

/** Reads the menu card picture. Returns the dishes found (maybe none). */
export async function readMenuImage(config: AiConfig, image: string, note: string) {
  const messages: Message[] = [
    { role: "system", content: prompt() },
    { role: "user", content: [{ type: "image_url", image_url: { url: image, detail: "high" } }, { type: "text", text: note ? `The owner says: ${note}` : "Read this menu card." }] },
  ];
  let promptTokens = 0;
  let completionTokens = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const answer = await askJson(config, messages, Math.max(8000, Number(process.env.AI_MENU_MAX_OUTPUT_TOKENS) || 0));
    promptTokens += answer.promptTokens;
    completionTokens += answer.completionTokens;
    const checked = checkMenu(answer.text);
    if (checked.ok) {
      if (!checked.items.length) console.error("[menu] no dishes found. The model said it sees:", checked.picture || "(nothing)", "| raw:", answer.text.slice(0, 300));
      return { items: checked.items, picture: checked.picture, promptTokens, completionTokens };
    }
    messages.push({ role: "assistant", content: answer.text }, { role: "user", content: `That did not match the schema:\n- ${checked.problems.join("\n- ")}\nSend the complete corrected JSON object again.` });
  }
  throw new AiError("I could not turn that picture into a menu. Try a sharper, straight-on photo.");
}

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";

/** Adds the confirmed dishes to the store, in categories that already exist or are made now. Never removes anything. */
export async function addMenuItems(tenantId: string, items: MenuItemInput[]) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query<{ id: string; name: string }>("SELECT id, name FROM categories WHERE tenant_id = $1", [tenantId]);
    const categoryIds = new Map(existing.rows.map((row) => [row.name.toLowerCase(), row.id]));
    const slots = await client.query<{ cat: number; prod: number }>(
      "SELECT COALESCE((SELECT MAX(sort_order) FROM categories WHERE tenant_id = $1), -1) AS cat, COALESCE((SELECT MAX(sort_order) FROM products WHERE tenant_id = $1), -1) AS prod",
      [tenantId]
    );
    let categoryOrder = slots.rows[0].cat + 1;
    let productOrder = slots.rows[0].prod + 1;
    let newCategories = 0;

    for (const item of items) {
      const key = item.category.toLowerCase();
      if (!categoryIds.has(key)) {
        const made = await client.query<{ id: string }>(
          "INSERT INTO categories (tenant_id, name, slug, sort_order) VALUES ($1, $2, $3, $4) RETURNING id",
          [tenantId, item.category, `${slugify(item.category)}-${randomUUID().slice(0, 6)}`, categoryOrder++]
        );
        categoryIds.set(key, made.rows[0].id);
        newCategories++;
      }
      await client.query(
        `INSERT INTO products (tenant_id, category_id, name, description, price, sort_order, slug)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [tenantId, categoryIds.get(key), item.name, item.description, item.price, productOrder++, `${slugify(item.name)}-${randomUUID().slice(0, 8)}`]
      );
    }
    await client.query("COMMIT");
    return { added: items.length, newCategories };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

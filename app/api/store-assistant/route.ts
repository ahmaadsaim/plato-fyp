import { answerCustomer, AssistantLimitError, type ChatTurn } from "@/lib/ai/storeAssistant";
import { getAiConfig } from "@/lib/ai/openai";
import { getAssistantSettings } from "@/lib/store/assistant";
import { getTenantBySlug } from "@/lib/tenant/repository";

const MAX_TURNS = 8;

/**
 * A customer's question to a store's assistant. Anyone can ask, like anyone can open the store.
 * Answers {reply, productIds}, or {error} with a sentence that can be shown as it is.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { store?: unknown; message?: unknown; history?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 500) : "";
  const slug = typeof body?.store === "string" ? body.store : "";
  if (!message || !slug) return Response.json({ error: "Please type a question." }, { status: 400 });

  try {
    const tenant = await getTenantBySlug(slug);
    const settings = tenant && getAiConfig() ? await getAssistantSettings(tenant.id) : null;
    if (!tenant || !settings?.enabled) return Response.json({ error: "The assistant is not available right now." }, { status: 404 });

    const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
    const answer = await answerCustomer(tenant, settings, readHistory(body?.history), message, visitor);
    return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AssistantLimitError) return Response.json({ error: error.message }, { status: 429 });
    // Customers never see why: the reason can name keys and models.
    console.error("[store-assistant]", error);
    return Response.json({ error: "Sorry, I could not answer that. Please try again." }, { status: 502 });
  }
}

function readHistory(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((turn): turn is ChatTurn => (turn?.role === "user" || turn?.role === "assistant") && typeof turn.text === "string" && !!turn.text.trim())
    .slice(-MAX_TURNS)
    .map((turn) => ({ role: turn.role, text: turn.text.slice(0, 600) }));
}

import { getCurrentUser } from "@/lib/auth";
import { AiError, getAiConfig } from "@/lib/ai/openai";
import { answerMenuPhoto, streamAnswer, suggestAction, wantsNewTheme } from "@/lib/ai/assistant";
import { createThemeFromBrief, createThemeFromReference, CustomThemeError } from "@/lib/theme/custom";
import { getThemeSummary } from "@/lib/theme/repository";
import { canUsePanelAnywhere, getStoreAccess, NO_ACCESS } from "@/lib/access/store";
import type { Panel } from "@/lib/access/panels";

/**
 * The assistant. The answer is sent as lines of JSON while it is being written:
 *   {t:"step"|"token"|"error", text}  and a final  {t:"done", action?, theme?}
 * A picture makes a theme from it; words that ask for a theme do the same; anything else is a chat
 * answer where the assistant may look up the store's orders, sales and menu with its tools.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    storeSlug?: string;
    storeName?: string;
    history?: { prompt: string; text: string }[];
    message?: string;
    /** A reference picture (data URL) to make a theme from. */
    image?: string;
    /** A photo of a menu card (data URL), to read the dishes from. */
    menuImage?: string;
  } | null;
  const message = body?.message?.trim().slice(0, 500) ?? "";
  const image = typeof body?.image === "string" ? body.image : undefined;
  const menuImage = typeof body?.menuImage === "string" ? body.menuImage : undefined;
  if (!message && !image && !menuImage) return Response.json({ error: "Empty message" }, { status: 400 });

  // The assistant lives on Home, and inside it a role reaches no further than its own panels do.
  const access = body?.storeSlug ? await getStoreAccess(body.storeSlug, user.id) : null;
  if (body?.storeSlug ? !access?.can("home") : !(await canUsePanelAnywhere(user.id, "home"))) {
    return Response.json({ error: NO_ACCESS }, { status: 403 });
  }
  const tenant = access?.tenant ?? null;
  const can = (panel: Panel) => access?.can(panel) ?? true;
  const mayDesign = access ? access.can("restaurant-theme") : await canUsePanelAnywhere(user.id, "restaurant-theme");
  // The panel falls back to its built-in replies when the AI is not set up.
  if (!getAiConfig()) return Response.json({ error: "not-configured" }, { status: 503 });

  const history = (body?.history ?? []).slice(-3).map((e) => ({ prompt: String(e.prompt), text: String(e.text) }));
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (line: object) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      const hooks = { onStep: (text: string) => send({ t: "step", text }), onToken: (text: string) => send({ t: "token", text }), onCard: (card: object) => send({ t: "card", card }) };
      try {
        if (menuImage) {
          if (!tenant) throw new AiError("Open your store first, then try again.");
          if (!can("restaurant-menu")) throw new AiError(NO_ACCESS);
          await answerMenuPhoto({ userId: user.id, tenantId: tenant.id }, menuImage, message, hooks);
          send({ t: "done" });
        } else if (image || wantsNewTheme(message)) {
          if (!mayDesign) throw new AiError(NO_ACCESS);
          const made = image ? await createThemeFromReference(user, image, message, hooks) : await createThemeFromBrief(user, message, hooks);
          const theme = await getThemeSummary(made.themeId, user.id);
          send({ t: "done", theme: theme && { ...made, summary: theme } });
        } else {
          const context = { userId: user.id, tenantId: tenant?.id ?? "", storeName: tenant?.name ?? body?.storeName ?? "", can };
          await streamAnswer(context, history, message, hooks);
          const action = suggestAction(message);
          send({ t: "done", action: action && can(action === "theme" ? "restaurant-theme" : "restaurant-menu") ? action : undefined });
        }
      } catch (error) {
        if (error instanceof CustomThemeError || error instanceof AiError) send({ t: "error", text: error.message });
        else {
          console.error("[assistant]", error);
          send({ t: "error", text: "Sorry, something went wrong. Please try again." });
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

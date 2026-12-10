import { getCurrentUser } from "@/lib/auth";
import { AiError, getAiConfig } from "@/lib/ai/openai";
import { streamAnswer, suggestAction, wantsNewTheme } from "@/lib/ai/assistant";
import { createThemeFromBrief, CustomThemeError } from "@/lib/theme/custom";
import { getThemeSummary } from "@/lib/theme/repository";

/**
 * The assistant. The answer is sent as lines of JSON while it is being written:
 *   {t:"step"|"token"|"error", text}  and a final  {t:"done", action?, theme?}
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    storeName?: string;
    history?: { prompt: string; text: string }[];
    message?: string;
  } | null;
  const message = body?.message?.trim().slice(0, 500) ?? "";
  if (!message) return Response.json({ error: "Empty message" }, { status: 400 });
  // The panel falls back to its built-in replies when the AI is not set up.
  if (!getAiConfig()) return Response.json({ error: "not-configured" }, { status: 503 });

  const history = (body?.history ?? []).slice(-3).map((e) => ({ prompt: String(e.prompt), text: String(e.text) }));
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (line: object) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
      try {
        if (wantsNewTheme(message)) {
          const made = await createThemeFromBrief(user, message, {
            onStep: (text) => send({ t: "step", text }),
            onToken: (text) => send({ t: "token", text }),
          });
          const theme = await getThemeSummary(made.themeId, user.id);
          send({ t: "done", theme: theme && { ...made, summary: theme } });
        } else {
          await streamAnswer(user.id, body?.storeName ?? "", history, message, (text) => send({ t: "token", text }));
          send({ t: "done", action: suggestAction(message) });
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

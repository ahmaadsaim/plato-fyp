/**
 * The one place the app talks to OpenAI. The key and model come from the environment:
 *   OPENAI_API_KEY   your key (server only; never prefix it with NEXT_PUBLIC_)
 *   OPENAI_MODEL     the model to use, e.g. a vision-capable chat model
 * Optional:
 *   OPENAI_BASE_URL  another OpenAI-compatible address (a proxy, or a local test server)
 */
export class AiError extends Error {}

export interface AiConfig {
  key: string;
  model: string;
  baseUrl: string;
}

export function getAiConfig(): AiConfig | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  if (!key || !model) return null;
  return { key, model, baseUrl: (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "") };
}

type Message = { role: "system" | "user"; content: string | Array<Record<string, unknown>> };

/** One chat request that must answer in JSON. Returns the text and what it cost in tokens. */
export async function askJson(config: AiConfig, messages: Message[], maxOutputTokens: number) {
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
      body: JSON.stringify({
        model: config.model,
        messages,
        response_format: { type: "json_object" },
        max_completion_tokens: maxOutputTokens,
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new AiError("The AI did not answer in time. Please try again.");
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("[openai]", response.status, detail.slice(0, 300));
    if (response.status === 401) throw new AiError("OpenAI rejected the API key. Check OPENAI_API_KEY.");
    if (response.status === 404 || /model/i.test(detail)) throw new AiError(`OpenAI could not use the model "${config.model}". Check OPENAI_MODEL.`);
    if (response.status === 429) throw new AiError("OpenAI says the account is out of quota or busy. Try again later.");
    throw new AiError("The AI request failed. Please try again.");
  }

  const body = (await response.json()) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = body.choices?.[0]?.message?.content ?? "";
  if (!text.trim()) {
    throw new AiError(
      body.choices?.[0]?.finish_reason === "length"
        ? "The model ran out of its token allowance before answering. Raise AI_THEME_MAX_OUTPUT_TOKENS."
        : "The AI returned an empty answer. Please try again."
    );
  }
  return { text, promptTokens: body.usage?.prompt_tokens ?? 0, completionTokens: body.usage?.completion_tokens ?? 0 };
}

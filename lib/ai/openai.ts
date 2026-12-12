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

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export type Message =
  | { role: "system" | "user"; content: string | Array<Record<string, unknown>> }
  | { role: "assistant"; content: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[] }
  | { role: "tool"; tool_call_id: string; content: string };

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
        ? "The model ran out of its token allowance before answering. Raise AI_THEME_MAX_OUTPUT_TOKENS (themes) or AI_MENU_MAX_OUTPUT_TOKENS (menu cards)."
        : "The AI returned an empty answer. Please try again."
    );
  }
  return { text, promptTokens: body.usage?.prompt_tokens ?? 0, completionTokens: body.usage?.completion_tokens ?? 0 };
}

/**
 * A chat request whose answer arrives in pieces. `onToken` is called with each piece as it comes.
 * Returns the whole text and what the request cost in tokens.
 */
export async function streamChat(
  config: AiConfig,
  messages: Message[],
  maxOutputTokens: number,
  onToken: (piece: string) => void,
  tools?: unknown[]
) {
  const send = (extra: Record<string, unknown>) =>
    fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.key}` },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
        stream_options: { include_usage: true },
        max_completion_tokens: maxOutputTokens,
        ...(tools?.length ? { tools } : {}),
        ...extra,
      }),
      signal: AbortSignal.timeout(90_000),
    });

  let response: Response;
  try {
    // Reasoning models (like gpt-6-sol) refuse function tools on this endpoint unless reasoning is off for that
    // request. The step that reads the tool results and writes the answer has no tools, so it still reasons.
    response = await send(tools?.length ? { reasoning_effort: process.env.AI_TOOLS_REASONING_EFFORT?.trim() || "none" } : {});
    // A model without reasoning does not know the setting; ask again without it.
    if (response.status === 400 && tools?.length) {
      const detail = await response.clone().text().catch(() => "");
      if (/reasoning_effort/.test(detail) && /unsupported|unknown|unrecognized|not supported with/i.test(detail) && !/Function tools with reasoning_effort/.test(detail)) {
        response = await send({});
      }
    }
  } catch {
    throw new AiError("The AI did not answer in time. Please try again.");
  }

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    console.error("[openai]", response.status, detail.slice(0, 300));
    if (response.status === 401) throw new AiError("OpenAI rejected the API key. Check OPENAI_API_KEY.");
    if (response.status === 404 || /model/i.test(detail)) throw new AiError(`OpenAI could not use the model "${config.model}". Check OPENAI_MODEL.`);
    if (response.status === 429) throw new AiError("OpenAI says the account is out of quota or busy. Try again later.");
    throw new AiError("The AI request failed. Please try again.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let promptTokens = 0;
  let completionTokens = 0;
  const calls: ToolCall[] = [];

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const chunk = JSON.parse(data) as {
          choices?: { delta?: { content?: string; tool_calls?: { index: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
        };
        // A tool call arrives in fragments, joined by their index.
        for (const part of chunk.choices?.[0]?.delta?.tool_calls ?? []) {
          const call = (calls[part.index] ??= { id: "", name: "", arguments: "" });
          if (part.id) call.id = part.id;
          if (part.function?.name) call.name += part.function.name;
          if (part.function?.arguments) call.arguments += part.function.arguments;
        }
        const piece = chunk.choices?.[0]?.delta?.content;
        if (piece) {
          text += piece;
          onToken(piece);
        }
        if (chunk.usage) {
          promptTokens = chunk.usage.prompt_tokens ?? 0;
          completionTokens = chunk.usage.completion_tokens ?? 0;
        }
      } catch {
        // A partial or non-JSON line: ignore it.
      }
    }
  }

  const toolCalls = calls.filter((call) => call.id && call.name);
  if (!text.trim() && !toolCalls.length) throw new AiError("The AI returned an empty answer. Please try again.");
  return { text, promptTokens, completionTokens, toolCalls };
}

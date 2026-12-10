/**
 * A tool is something the assistant can look up or do for the store owner.
 * Each tool lives in its own file in this folder and is listed in index.ts.
 * Tools here only READ the store's own data; the assistant never changes anything through them.
 */
export interface ToolContext {
  tenantId: string;
  userId: string;
  storeName: string;
}

export interface AiTool {
  name: string;
  /** Tells the model when to use it. */
  description: string;
  /** JSON schema of the arguments. */
  parameters: Record<string, unknown>;
  /** Shown to the owner while the tool runs, e.g. "Checking your orders". */
  step: string;
  run: (context: ToolContext, args: Record<string, unknown>) => Promise<unknown>;
}

export const NO_ARGS = { type: "object", properties: {}, additionalProperties: false };

/** Keeps what goes back to the model small, so answers stay cheap. */
export const shorten = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

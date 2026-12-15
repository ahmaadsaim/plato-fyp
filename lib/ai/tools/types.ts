import type { Panel } from "@/lib/access/panels";

/**
 * A tool is something the assistant can look up or do for the store owner.
 * Each tool lives in its own file in this folder and is listed in index.ts.
 * Tools here only READ the store's own data; the assistant never changes anything through them.
 */
export interface ToolContext {
  tenantId: string;
  userId: string;
  storeName: string;
  /** Whether the person asking can open a panel. The owner can open all of them. */
  can: (panel: Panel) => boolean;
}

/** What the panel draws under an answer, so the text itself can stay short. */
export type AssistantCard =
  | {
      type: "orders";
      symbol: string;
      /** How many orders match, which can be more than are shown. */
      total: number;
      orders: { number: number; status: string; customer: string; total: number; placed: string; items: string }[];
    }
  | {
      type: "sales";
      symbol: string;
      today: { revenue: number; orders: number };
      week: { revenue: number; orders: number; average: number };
      waiting: number;
      days: { label: string; revenue: number }[];
    }
  | MenuCard;

/** Dishes read from a menu card, waiting for the owner to confirm them. */
export type MenuCard = { type: "menu"; symbol: string; items: { name: string; description: string; price: number; category: string }[] };

export interface AiTool {
  name: string;
  /** The dashboard panel that shows the same data. People who can't open it can't use the tool. */
  panel: Panel;
  /** Tells the model when to use it. */
  description: string;
  /** JSON schema of the arguments. */
  parameters: Record<string, unknown>;
  /** Shown to the owner while the tool runs, e.g. "Checking your orders". */
  step: string;
  run: (context: ToolContext, args: Record<string, unknown>) => Promise<unknown>;
  /** Turns the tool's result into a card shown under the answer (optional). */
  card?: (output: any) => AssistantCard | null; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export const NO_ARGS = { type: "object", properties: {}, additionalProperties: false };

/** Keeps what goes back to the model small, so answers stay cheap. */
export const shorten = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

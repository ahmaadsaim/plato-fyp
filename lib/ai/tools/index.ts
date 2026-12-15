import { listOrders } from "./orders";
import { salesSummary } from "./sales";
import { listProducts } from "./menu";
import { storeInfo } from "./store";
import type { AiTool, AssistantCard, ToolContext } from "./types";

/**
 * Every tool the assistant can use. To give it a new ability, add a file in this folder
 * that exports an AiTool, then list it here.
 */
export const TOOLS: AiTool[] = [listOrders, salesSummary, listProducts, storeInfo];

/** The tools this person may use, in the form OpenAI expects. */
export const toolSpecs = (context: ToolContext) =>
  TOOLS.filter((tool) => context.can(tool.panel)).map((tool) => ({ type: "function" as const, function: { name: tool.name, description: tool.description, parameters: tool.parameters } }));

/** Runs one tool the model asked for. Errors are handed back as text so the model can explain them. */
export async function runTool(context: ToolContext, name: string, rawArguments: string): Promise<{ result: string; step: string; card?: AssistantCard }> {
  const tool = TOOLS.find((candidate) => candidate.name === name && context.can(candidate.panel));
  if (!tool) return { result: JSON.stringify({ error: "Unknown tool" }), step: "Working" };
  try {
    const args = rawArguments ? (JSON.parse(rawArguments) as Record<string, unknown>) : {};
    const output = await tool.run(context, args);
    // Large results would cost tokens and add nothing.
    return { result: JSON.stringify(output).slice(0, 6000), step: tool.step, card: tool.card?.(output) ?? undefined };
  } catch (error) {
    console.error(`[assistant tool ${name}]`, (error as Error).message);
    return { result: JSON.stringify({ error: "That information could not be loaded." }), step: tool.step };
  }
}

export type { AiTool, AssistantCard, ToolContext };

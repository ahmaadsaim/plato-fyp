"use server";

import { requireUser } from "@/lib/auth";
import { askAssistant, type AssistantAnswer } from "@/lib/ai/assistant";

/** The AI's answer, or null when no AI is set up (the panel then uses its built-in replies). */
export async function askAssistantAction(
  storeName: string,
  history: { prompt: string; text: string }[],
  message: string
): Promise<AssistantAnswer | null> {
  const user = await requireUser();
  if (!message.trim()) return null;
  return askAssistant(user.id, storeName, history, message.trim());
}

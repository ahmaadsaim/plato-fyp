import { pool } from "@/lib/db";
import { getAiConfig } from "@/lib/ai/openai";
import { StoreValidationError } from "./repository";
import {
  ASSISTANT_NAME_MAX,
  DEFAULT_ASSISTANT,
  type AssistantProfile,
  type AssistantSettings,
  type PublicAssistant,
} from "./assistantSettings";

const ICON_PICTURE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const ICON_MAX_LENGTH = 150_000;

export async function getAssistantSettings(tenantId: string): Promise<AssistantSettings> {
  const { rows } = await pool.query<AssistantSettings>(
    `SELECT enabled, name, icon, instructions, instructions_file AS "instructionsFile" FROM store_assistants WHERE tenant_id = $1`,
    [tenantId]
  );
  return rows[0] ?? DEFAULT_ASSISTANT;
}

/** What a store's website shows, or null when the owner switched it off or the AI is not set up. */
export async function getPublicAssistant(tenantId: string): Promise<PublicAssistant | null> {
  if (!getAiConfig()) return null;
  try {
    const { enabled, name, icon } = await getAssistantSettings(tenantId);
    return enabled ? { name, icon } : null;
  } catch (error) {
    // The website must open even when this cannot be read.
    console.warn("[store-assistant] Could not load settings:", (error as Error).message);
    return null;
  }
}

/** Writes only the given columns, so the switch, the form and the file never overwrite each other. */
async function save(tenantId: string, columns: Record<string, unknown>): Promise<AssistantSettings> {
  const names = Object.keys(columns);
  if (names.length) {
    await pool.query(
      `INSERT INTO store_assistants (tenant_id, ${names.join(", ")})
       VALUES ($1, ${names.map((_, i) => `$${i + 2}`).join(", ")})
       ON CONFLICT (tenant_id) DO UPDATE SET ${names.map((n) => `${n} = EXCLUDED.${n}`).join(", ")}, updated_at = NOW()`,
      [tenantId, ...Object.values(columns)]
    );
  }
  return getAssistantSettings(tenantId);
}

export async function saveAssistantProfile(tenantId: string, changes: Partial<AssistantProfile>): Promise<AssistantSettings> {
  const columns: Record<string, unknown> = {};

  if (changes.enabled !== undefined) columns.enabled = changes.enabled === true;
  if (changes.name !== undefined) {
    const name = String(changes.name).replace(/\s+/g, " ").trim() || DEFAULT_ASSISTANT.name;
    if (name.length > ASSISTANT_NAME_MAX) throw new StoreValidationError(`Keep the name under ${ASSISTANT_NAME_MAX} characters.`);
    columns.name = name;
  }
  if (changes.icon !== undefined) {
    const icon = String(changes.icon);
    if (icon && (icon.length > ICON_MAX_LENGTH || !ICON_PICTURE.test(icon))) {
      throw new StoreValidationError("That picture could not be used. Please try another one.");
    }
    columns.icon = icon;
  }
  return save(tenantId, columns);
}

/** Replaces the owner's instructions; null removes them. */
export function saveAssistantInstructions(tenantId: string, file: { name: string; text: string } | null) {
  return save(tenantId, { instructions: file?.text ?? "", instructions_file: file?.name ?? "" });
}

/** What the storefront assistant is made of. Safe to import in the browser. */
export interface AssistantSettings {
  enabled: boolean;
  name: string;
  /** The owner's picture as a small data: URL, or "" for the default graphic. */
  icon: string;
  /** The text of the owner's uploaded file: their own facts and rules. Never sent to the storefront. */
  instructions: string;
  /** The name of that file, or "" when there is none. */
  instructionsFile: string;
}

/** The part a store's customers can see. */
export type PublicAssistant = Pick<AssistantSettings, "name" | "icon">;

/** What the owner changes directly; the instructions only change by uploading or removing a file. */
export type AssistantProfile = Pick<AssistantSettings, "enabled" | "name" | "icon">;

export const ASSISTANT_NAME_MAX = 40;
/** Characters. The whole text goes with every question, so a longer one costs more each time. */
export const ASSISTANT_INSTRUCTIONS_MAX = 12_000;
export const INSTRUCTIONS_FILE_TYPES = [".pdf", ".docx", ".txt", ".md"];
export const INSTRUCTIONS_FILE_MAX_MB = 2;

export const DEFAULT_ASSISTANT: AssistantSettings = {
  enabled: true,
  name: "Plato Assistant",
  icon: "",
  instructions: "",
  instructionsFile: "",
};

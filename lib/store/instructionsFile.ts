import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { ASSISTANT_INSTRUCTIONS_MAX, INSTRUCTIONS_FILE_MAX_MB } from "./assistantSettings";
import { StoreValidationError } from "./repository";

/** Reads the words out of the owner's instructions file. Only the text is kept, never the file. */
export async function readInstructionsFile(file: File): Promise<{ name: string; text: string }> {
  if (file.size > INSTRUCTIONS_FILE_MAX_MB * 1024 * 1024) {
    throw new StoreValidationError(`That file is too big. Use one under ${INSTRUCTIONS_FILE_MAX_MB} MB.`);
  }
  const type = file.name.toLowerCase().split(".").pop();
  const bytes = new Uint8Array(await file.arrayBuffer());

  let raw: string;
  try {
    if (type === "pdf") {
      raw = (await extractText(await getDocumentProxy(bytes), { mergePages: true })).text;
    } else if (type === "docx") {
      raw = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    } else if (type === "txt" || type === "md") {
      // Windows Notepad can save as UTF-16, which starts with these two bytes.
      raw = new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : "utf-8").decode(bytes);
    } else {
      throw new StoreValidationError("Use a PDF, Word (.docx) or text file.");
    }
  } catch (error) {
    if (error instanceof StoreValidationError) throw error;
    console.warn("[store-assistant] Could not read an instructions file:", (error as Error).message);
    throw new StoreValidationError("That file could not be opened. It may be damaged or locked with a password.");
  }

  const text = raw
    .replace(/\r\n?/g, "\n")
    // Control characters carry no meaning here, and the database refuses some of them.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!text) throw new StoreValidationError("There is no text in that file. A scanned page is only a picture: use a file with typed text.");
  if (text.length > ASSISTANT_INSTRUCTIONS_MAX) {
    throw new StoreValidationError(
      `That file has ${text.length.toLocaleString("en")} characters. Shorten it to ${ASSISTANT_INSTRUCTIONS_MAX.toLocaleString("en")} or fewer.`
    );
  }
  return { name: file.name.slice(-120), text };
}

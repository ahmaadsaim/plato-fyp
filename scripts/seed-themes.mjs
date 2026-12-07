import fs from "node:fs/promises";
import path from "node:path";

const THEMES_DIR = path.join(process.cwd(), "storefront", "themes");
const TOKEN_KEYS = ["colors", "typography", "spacing", "radius", "shadows", "layout", "animation"];

const readJson = async (file) => JSON.parse(await fs.readFile(file, "utf8"));

/**
 * Copies every theme in storefront/themes into the `themes` table.
 * The JSON files are the source of truth for these built-in themes, so rerunning
 * overwrites their rows. `is_active` is left alone once a row has content.
 */
export async function seedThemes(client) {
  const entries = await fs.readdir(THEMES_DIR, { withFileTypes: true });
  const ids = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

  for (const [index, id] of ids.entries()) {
    const dir = path.join(THEMES_DIR, id);
    const meta = await readJson(path.join(dir, "metadata.json"));
    const tokensFile = await readJson(path.join(dir, meta.tokens || "tokens.json"));
    const layout = await readJson(path.join(dir, meta.layout || "layout.json"));
    const tokens = Object.fromEntries(
      TOKEN_KEYS.filter((key) => tokensFile[key]).map((key) => [key, tokensFile[key]])
    );

    await client.query(
      `INSERT INTO themes
         (id, name, description, version, category, tags, preview_image_url, tokens, layout, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         version = EXCLUDED.version,
         category = EXCLUDED.category,
         tags = EXCLUDED.tags,
         preview_image_url = EXCLUDED.preview_image_url,
         tokens = EXCLUDED.tokens,
         layout = EXCLUDED.layout,
         sort_order = EXCLUDED.sort_order`,
      [
        id,
        meta.name,
        meta.description || "",
        tokensFile.version || "1.0.0",
        tokensFile.metadata?.category ?? null,
        tokensFile.metadata?.tags ?? [],
        tokensFile.metadata?.previewImage ?? null,
        JSON.stringify(tokens),
        JSON.stringify(layout),
        id === "modern" ? 0 : index + 1,
      ]
    );
  }

  return ids.length;
}

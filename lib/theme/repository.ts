import fs from "fs/promises";
import path from "path";
import { pool } from "@/lib/db";
import type {
  ThemeConfig,
  PageConfig,
  ThemeSummary,
  ThemeTokens,
  ThemeLayoutJson,
  ThemeMetadataFile,
} from "./types";

/**
 * Themes are read from the `themes` table.
 * The JSON files in storefront/themes (which seed that table) are only a fallback
 * for when the database is unreachable or has not been seeded yet.
 */
const THEMES_DIR = path.join(process.cwd(), "storefront", "themes");
const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

interface ThemeRow {
  id: string;
  name: string;
  description: string;
  version: string;
  category: string | null;
  tags: string[];
  preview_image_url: string | null;
  tokens: ThemeTokens;
  layout: ThemeLayoutJson;
  is_active: boolean;
}

// Rows without colours are placeholders that the seed has not filled in yet.
const SELECT_THEMES = `
  SELECT id, name, description, version, category, tags, preview_image_url, tokens, layout, is_active
  FROM themes
  WHERE tokens ? 'colors'`;

async function queryThemes(sql: string, params: unknown[] = []): Promise<ThemeRow[]> {
  try {
    const result = await pool.query<ThemeRow>(sql, params);
    return result.rows;
  } catch (error) {
    console.warn("[themeRepository] Database unavailable, using theme files:", (error as Error).message);
    return [];
  }
}

function toThemeConfig(row: ThemeRow): ThemeConfig {
  return {
    id: row.id,
    name: row.name,
    version: row.version,
    description: row.description,
    metadata: {
      category: row.category ?? undefined,
      tags: row.tags,
      previewImage: row.preview_image_url ?? undefined,
    },
    tokens: row.tokens,
    layout: row.layout,
    supportedSections: row.layout.pages?.home?.map((s) => s.type) || [],
  };
}

function toSummary(theme: ThemeConfig): ThemeSummary {
  return {
    id: theme.id,
    name: theme.name,
    version: theme.version,
    description: theme.description,
    previewImage: theme.metadata?.previewImage,
    tags: theme.metadata?.tags,
    tokens: theme.tokens,
    templates: theme.layout?.templates,
    design: theme.layout?.pages?.home?.[0]?.settings?.variant as string | undefined,
  };
}

async function readThemeFiles(themeId: string): Promise<ThemeConfig> {
  if (!THEME_ID_PATTERN.test(themeId)) {
    throw new Error(`[themeRepository] Invalid theme ID "${themeId}".`);
  }

  const dir = path.join(THEMES_DIR, themeId);
  const readJson = async (file: string) => JSON.parse(await fs.readFile(path.join(dir, file), "utf-8"));

  const meta: ThemeMetadataFile = await readJson("metadata.json");
  const tokensData = await readJson(meta.tokens || "tokens.json");
  const layout: ThemeLayoutJson = await readJson(meta.layout || "layout.json");
  const { colors, typography, spacing, radius, shadows, animation } = tokensData;

  return {
    id: themeId,
    name: meta.name,
    version: tokensData.version || "1.0.0",
    description: meta.description || "",
    metadata: tokensData.metadata,
    tokens: { colors, typography, spacing, radius, shadows, layout: tokensData.layout, animation },
    layout,
    supportedSections: layout.pages?.home?.map((s) => s.type) || [],
  };
}

/** Loads the complete theme configuration by theme ID. */
export async function loadTheme(themeId: string): Promise<ThemeConfig> {
  const [row] = await queryThemes(`${SELECT_THEMES} AND id = $1`, [themeId]);
  return row ? toThemeConfig(row) : readThemeFiles(themeId);
}

export async function isValidTheme(themeId: string): Promise<boolean> {
  if (!themeId || typeof themeId !== "string") return false;
  try {
    await loadTheme(themeId);
    return true;
  } catch {
    return false;
  }
}

/**
 * Themes an owner can pick from. `is_active = false` hides a theme here
 * while stores already using it keep loading it.
 */
export async function getAvailableThemes(): Promise<ThemeSummary[]> {
  const rows = await queryThemes(`${SELECT_THEMES} ORDER BY sort_order, name`);
  if (rows.length > 0) {
    return rows.filter((row) => row.is_active).map((row) => toSummary(toThemeConfig(row)));
  }

  try {
    const entries = await fs.readdir(THEMES_DIR, { withFileTypes: true });
    const themes = await Promise.all(
      entries.filter((e) => e.isDirectory()).map((e) => readThemeFiles(e.name))
    );
    return themes.map(toSummary);
  } catch (error) {
    console.error("[themeRepository] Error listing available themes:", error);
    return [];
  }
}

/** Loads the page structure for a theme from its layout. */
export async function loadPage(themeId: string, pageName: string = "home"): Promise<PageConfig> {
  const theme = await loadTheme(themeId);
  const sections = theme.layout?.pages?.[pageName] || [];

  return {
    page: pageName,
    title: `${theme.name} ${pageName.charAt(0).toUpperCase() + pageName.slice(1)}`,
    sections,
  };
}

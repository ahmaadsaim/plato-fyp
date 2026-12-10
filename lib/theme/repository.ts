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
  created_by: string | null;
  creator_name: string;
  visibility: "public" | "private";
  origin: "platform" | "ai";
  status: "draft" | "ready";
  best_for: string;
  check_report: { passed: number; total: number } | null;
  uses: number;
}

// Rows without colours are placeholders that the seed has not filled in yet.
const SELECT_THEMES = `
  SELECT id, name, description, version, category, tags, preview_image_url, tokens, layout, is_active,
         created_by, creator_name, visibility, origin, status, best_for, check_report,
         (SELECT COUNT(*)::int FROM tenants WHERE tenants.theme_id = themes.id) AS uses
  FROM themes
  WHERE tokens ? 'colors'`;

/** What a theme card shows besides its look. */
function themeInfo(row: ThemeRow, userId?: string) {
  return {
    creatorName: row.creator_name,
    visibility: row.visibility,
    origin: row.origin,
    bestFor: row.best_for || undefined,
    uses: row.uses,
    mine: !!userId && row.created_by === userId,
    checks: row.check_report ? { passed: row.check_report.passed, total: row.check_report.total } : undefined,
  };
}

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
 * The themes on an owner's own list: everything built in, what they made, what they took from
 * "Explore themes" and what their stores already use. `is_active = false` hides a built-in theme
 * here while stores already using it keep loading it. Without an owner: built-in and public ones.
 */
export async function getAvailableThemes(userId?: string): Promise<ThemeSummary[]> {
  const rows = userId
    ? await queryThemes(
        `${SELECT_THEMES} AND status = 'ready' AND (
           (is_active AND origin = 'platform')
           OR created_by = $1
           OR id IN (SELECT theme_id FROM user_themes WHERE user_id = $1)
           OR id IN (SELECT theme_id FROM tenants WHERE user_id = $1)
         ) ORDER BY sort_order, name`,
        [userId]
      )
    : await queryThemes(`${SELECT_THEMES} AND status = 'ready' AND is_active AND visibility = 'public' ORDER BY sort_order, name`);
  if (rows.length > 0) {
    return rows.map((row) => ({ ...toSummary(toThemeConfig(row)), ...themeInfo(row, userId) }));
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

/** Public themes made by owners, most used first. (Built-in themes are already on everyone's list.) */
export async function getThemeLibrary(userId: string, search = "", limit = 60): Promise<ThemeSummary[]> {
  const term = `%${search.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await queryThemes(
    `${SELECT_THEMES} AND status = 'ready' AND is_active AND visibility = 'public' AND origin <> 'platform'
       AND layout #>> '{pages,home,0,settings,variant}' IS NOT NULL
       AND (name ILIKE $1 OR creator_name ILIKE $1 OR best_for ILIKE $1 OR description ILIKE $1)
     ORDER BY uses DESC, published_at DESC NULLS LAST, name
     LIMIT $2`,
    [term, Math.min(Math.max(limit, 1), 100)]
  );
  return rows.map((row) => ({ ...toSummary(toThemeConfig(row)), ...themeInfo(row, userId) }));
}

/** One theme as the signed-in owner may see it: their own (even a draft) or a public one. */
export async function getThemeSummary(themeId: string, userId: string): Promise<ThemeSummary | null> {
  const [row] = await queryThemes(
    `${SELECT_THEMES} AND id = $2 AND (created_by = $1 OR (status = 'ready' AND (visibility = 'public' OR origin = 'platform')))`,
    [userId, themeId]
  );
  return row ? { ...toSummary(toThemeConfig(row)), ...themeInfo(row, userId) } : null;
}

/**
 * Whether this owner may put the theme on a store: built-in and public ones, their own, and
 * (so a store never gets stuck) the one that store already has.
 */
export async function canUseTheme(
  themeId: string,
  userId: string,
  currentThemeId?: string,
  /** Also accept the owner's own unfinished themes (to preview them). */
  includeOwnDrafts = false
): Promise<boolean> {
  if (!themeId || typeof themeId !== "string") return false;
  if (themeId === currentThemeId) return isValidTheme(themeId);
  const rows = await queryThemes(`${SELECT_THEMES} AND id = $2 AND (status = 'ready' OR ($3 AND created_by = $1)) AND (origin = 'platform' OR visibility = 'public' OR created_by = $1)`, [userId, themeId, includeOwnDrafts]);
  if (rows.length) return true;
  // No database rows at all (not seeded, or offline): the theme files are all there is.
  const any = await queryThemes(`${SELECT_THEMES} LIMIT 1`);
  return any.length === 0 && (await isValidTheme(themeId));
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

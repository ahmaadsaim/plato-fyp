import React from "react";
import Link from "next/link";
import {
  loadTheme,
  loadPage,
} from "@/lib/theme/repository";
import { loadRestaurantCatalog } from "@/lib/catalog/repository";
import { ThemeDemoViewer } from "@/components/demo/ThemeDemoViewer";
import { DARK_SURFACE } from "@/components/ui/DarkBackdrop";

interface ThemeDemoPageProps {
  params: Promise<{ themeId: string }>;
}

export const dynamic = "force-dynamic";

/**
 * Server Component for /demo/[themeId]
 * Loads theme configuration, page configuration, and restaurant sample catalog data.
 */
export default async function ThemeDemoPage({ params }: ThemeDemoPageProps) {
  const { themeId } = await params;

  let themeConfig = null;
  let pageConfig = null;
  let catalogData = null;

  try {
    const results = await Promise.all([
      loadTheme(themeId),
      loadPage(themeId, "home"),
      loadRestaurantCatalog(),
    ]);
    themeConfig = results[0];
    pageConfig = results[1];
    catalogData = results[2];
  } catch (error) {
    console.error(`[ThemeDemoPage] Failed to load theme '${themeId}':`, error);
  }

  if (!themeConfig || !pageConfig || !catalogData) {
    return (
      <div className={`min-h-screen text-white flex flex-col items-center justify-center p-6 text-center ${DARK_SURFACE}`}>
        <div className="max-w-md p-8 rounded-2xl bg-white/[0.04] border border-white/10 shadow-xl">
          <span className="text-4xl mb-4 block">🔍</span>
          <h1 className="text-2xl font-black mb-2">Theme Not Found</h1>
          <p className="text-sm text-zinc-400 mb-6">
            Could not load theme configuration for ID <code>&quot;{themeId}&quot;</code>.
          </p>
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white transition-colors"
          >
            ← Return to Theme Directory
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ThemeDemoViewer
      initialTheme={themeConfig}
      initialPage={pageConfig}
      restaurant={catalogData.restaurant}
      products={catalogData.products}
      categories={catalogData.categories}
    />
  );
}

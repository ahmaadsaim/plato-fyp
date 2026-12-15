"use client";

import type { TrackedOrder } from "@/lib/orders/track";
import React, { useMemo } from "react";
import type {
  ThemeConfig,
  PageConfig,
  RestaurantData,
  ProductData,
  CategoryData,
  SectionConfig,
} from "@/lib/theme/types";
import { resolveThemeCssVariables } from "@/lib/theme/resolveTokens";
import { HomeTemplate } from "./templates/HomeTemplate";
import { ClassicHomeTemplate } from "./templates/ClassicHomeTemplate";
import { fontVariables } from "./designs/fonts";
import { PageProvider } from "./PageContext";

export interface ThemeRendererProps {
  theme: ThemeConfig;
  page?: string | PageConfig;
  restaurant: RestaurantData;
  products: ProductData[];
  categories: CategoryData[];
  className?: string;
  /** The dish shown when `page` is "product". */
  productId?: string;
  /** The order shown on the tracking page. */
  track?: TrackedOrder;
  /** Shown over the page in the theme's own colours (the store assistant). */
  children?: React.ReactNode;
}

/** Pages a theme's layout does not describe still get a top bar, their content and a footer. */
const FALLBACK_PAGES: Record<string, SectionConfig[]> = {
  product: [
    { id: "navbar-1", type: "navbar" },
    { id: "product-detail-1", type: "product-detail" },
    { id: "footer-1", type: "footer" },
  ],
  checkout: [
    { id: "navbar-1", type: "navbar" },
    { id: "checkout-1", type: "checkout" },
    { id: "footer-1", type: "footer" },
  ],
  track: [
    { id: "navbar-1", type: "navbar" },
    { id: "track-1", type: "track" },
    { id: "footer-1", type: "footer" },
  ],
};

/**
 * THE SINGLE UNIFIED THEMERENDERER.
 * Used identically by:
 * - Live tenant storefront
 * - Theme gallery preview
 * - Theme demo viewer
 *
 * Flow:
 * Theme + Overrides -> resolveTokens (CSS variables) -> Resolve Template -> Template renders Sections -> Components -> HTML
 */
export function ThemeRenderer({
  theme,
  page = "home",
  restaurant,
  products,
  categories,
  className = "",
  productId,
  track,
  children,
}: ThemeRendererProps) {
  // 1. Resolve tokens into CSS custom properties
  const cssVariables = useMemo(() => {
    return resolveThemeCssVariables(theme.tokens);
  }, [theme.tokens]);

  // 2. Resolve page sections
  const { pageKey, sections } = useMemo(() => {
    if (typeof page === "object" && page !== null) {
      return {
        pageKey: page.page || "home",
        sections: page.sections || [],
      };
    }
    const key = page || "home";
    // The tracking page is drawn like the checkout of the same design.
    const fromCheckout = key === "track"
      ? theme.layout?.pages?.checkout?.map((section) => (section.type === "checkout" ? { ...section, id: "track-1", type: "track" } : section))
      : undefined;
    const resolvedSections = theme.layout?.pages?.[key] || fromCheckout || FALLBACK_PAGES[key] || [];
    return {
      pageKey: key,
      sections: resolvedSections,
    };
  }, [page, theme.layout]);

  // 3. Resolve template component based on layout.templates[pageKey]
  const templateName = theme.layout?.templates?.[pageKey] || "restaurant-home";

  const renderTemplate = (resolvedSections: SectionConfig[]) => {
    const props = {
      sections: resolvedSections,
      theme: theme.tokens,
      restaurant,
      products,
      categories,
    };

    switch (templateName) {
      case "classic-restaurant-home":
        return <ClassicHomeTemplate {...props} />;
      case "restaurant-home":
      default:
        return <HomeTemplate {...props} />;
    }
  };

  return (
    <div
      id="theme-root"
      data-shape={theme.tokens.style?.shape}
      data-headings={theme.tokens.style?.headings}
      style={cssVariables}
      className={`theme-container ${fontVariables} min-h-screen w-full transition-colors duration-300 ${className}`}
    >
      <PageProvider value={{ page: pageKey, productId, track }}>
        {renderTemplate(sections)}
        {children}
      </PageProvider>
    </div>
  );
}

export default ThemeRenderer;

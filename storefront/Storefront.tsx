"use client";

import React from "react";
import type { StorefrontData } from "@/lib/theme/types";
import type { TrackedOrder } from "@/lib/orders/track";
import { StoreProvider } from "./context/StoreContext";
import { ThemeRenderer } from "./ThemeRenderer";

export interface StorefrontProps {
  data: StorefrontData;
  className?: string;
  /** "home", "product" or "checkout". */
  page?: string;
  productId?: string;
  /** Dishes already in the basket, for showing the checkout in the theme editor. */
  sampleCart?: boolean;
  /** The order a customer is following, on the tracking page. */
  track?: TrackedOrder;
}

/**
 * Top-level Storefront Component.
 * Receives prepared StorefrontData and orchestrates:
 * 1. StoreProvider for cart, ordering, and branch state
 * 2. ThemeRenderer for dynamic JSON-driven layout, sections & design tokens
 */
export function Storefront({ data, className = "", page = "home", productId, sampleCart, track }: StorefrontProps) {
  return (
    <StoreProvider initialConfig={data.storeConfig} sampleCart={sampleCart}>
      <ThemeRenderer
        theme={data.theme}
        restaurant={data.restaurant}
        products={data.products}
        categories={data.categories}
        className={className}
        page={page}
        productId={productId}
        track={track}
      />
    </StoreProvider>
  );
}

export default Storefront;

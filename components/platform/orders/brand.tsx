"use client";

import React from "react";
import type { PosBrand } from "@/lib/orders/posMenu";
import { imageUrl } from "@/lib/media/url";
import { fontVariables } from "@/storefront/designs/fonts";

/**
 * Short names for the store's theme, on top of the `--theme-*` variables the storefront sets,
 * with fallbacks for themes that leave a colour out. The till and the kitchen display use these.
 */
const STATION_VARS = {
  "--pos-bg": "var(--theme-color-background, #ffffff)",
  "--pos-card": "var(--theme-color-card, #ffffff)",
  "--pos-text": "var(--theme-color-text, #111111)",
  "--pos-muted": "var(--theme-color-muted-text, color-mix(in srgb, var(--pos-text) 58%, transparent))",
  "--pos-line": "var(--theme-color-border, color-mix(in srgb, var(--pos-text) 14%, transparent))",
  "--pos-soft": "color-mix(in srgb, var(--pos-text) 6%, transparent)",
  "--pos-primary": "var(--theme-color-primary, #111111)",
  "--pos-btn": "var(--theme-color-button, var(--pos-primary))",
  "--pos-on-btn": "var(--theme-color-button-text, #ffffff)",
  "--pos-radius": "var(--theme-radius-card, 16px)",
  "--pos-radius-btn": "var(--theme-radius-button, 12px)",
  "--pos-heading": "var(--theme-font-heading, inherit)",
} as React.CSSProperties;

/** The store's theme as CSS: put it on the element that holds the station (and its header). */
export function brandStyle(brand: PosBrand): React.CSSProperties {
  return {
    ...brand.vars,
    ...STATION_VARS,
    background: "var(--pos-bg)",
    color: "var(--pos-text)",
    fontFamily: "var(--theme-font-family, inherit)",
  };
}

/** Wraps a station in the store's theme: colours, fonts and the theme's corner and heading style. */
export function BrandScope({ brand, className = "", children }: { brand: PosBrand; className?: string; children: React.ReactNode }) {
  return (
    // `theme-root` lets the storefront's corner and heading rules apply here too.
    <div id="theme-root" data-shape={brand.shape} data-headings={brand.headings} style={brandStyle(brand)} className={`${fontVariables} ${className}`}>
      {children}
    </div>
  );
}

export function BrandLogo({ brand, className = "" }: { brand: PosBrand; className?: string }) {
  return brand.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl(brand.logo, 160)} alt={brand.name} className={`object-contain ${className}`} />
  ) : (
    <span
      className={`flex items-center justify-center rounded-[var(--pos-radius-btn)] font-black ${className}`}
      style={{ background: "var(--pos-btn)", color: "var(--pos-on-btn)", fontFamily: "var(--pos-heading)" }}
    >
      {brand.name.charAt(0).toUpperCase()}
    </span>
  );
}

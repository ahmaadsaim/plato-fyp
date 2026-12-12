import type { ComponentType } from "react";
import type { SectionComponentProps, SectionRegistry } from "@/lib/theme/types";
import { NavbarSection } from "./sections/NavbarSection";
import { HeroSection } from "./sections/HeroSection";
import { CategorySection } from "./sections/CategorySection";
import { ProductGridSection } from "./sections/ProductGridSection";
import { PromoSection } from "./sections/PromoSection";
import { FooterSection } from "./sections/FooterSection";
import { crunch } from "./designs/crunch";
import { maison } from "./designs/maison";
import { street } from "./designs/street";
import { bloom } from "./designs/bloom";
import { pageSections } from "./designs/pages";
import { flex } from "./designs/flex";

/**
 * Global section registry mapping JSON section "type" strings
 * to their corresponding React Section component implementations.
 * Strict type safety ensures only supported sections can be rendered.
 */
export const sectionRegistry: SectionRegistry = {
  navbar: NavbarSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  hero: HeroSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  categories: CategorySection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  "product-grid": ProductGridSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  products: ProductGridSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  promo: PromoSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  footer: FooterSection as unknown as ComponentType<SectionComponentProps<Record<string, unknown>>>,
  // The product and checkout pages: the neutral kit unless a design draws its own.
  ...(pageSections.classic as unknown as SectionRegistry),
};

/**
 * Full designs: a theme picks one with `"variant"` in a section's settings,
 * and that section is drawn by the design's own component instead.
 */
const designs = {
  crunch: { ...crunch, ...pageSections.crunch },
  maison: { ...maison, ...pageSections.maison },
  street: { ...street, ...pageSections.street },
  bloom: { ...bloom, ...pageSections.bloom },
  flex,
} as unknown as Record<string, SectionRegistry>;

/**
 * Component lookup from the section registry.
 * Returns null if the type is unknown or unregistered.
 */
export function getSectionComponent(
  type: string,
  variant?: unknown
): ComponentType<SectionComponentProps<Record<string, unknown>>> | null {
  if (!type || typeof type !== "string") {
    return null;
  }
  const design = typeof variant === "string" && Object.hasOwn(designs, variant) ? designs[variant] : undefined;
  return design?.[type] || sectionRegistry[type] || null;
}

/**
 * Check if a section type is supported in the registry.
 */
export function isSectionSupported(type: string): boolean {
  return Boolean(sectionRegistry[type]);
}

/**
 * Retrieve list of all currently registered section type keys.
 */
export function getRegisteredSectionTypes(): string[] {
  return Object.keys(sectionRegistry);
}

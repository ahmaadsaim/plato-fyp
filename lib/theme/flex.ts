import type { SectionConfig, ThemeLayoutJson } from "./types";
import type { DesignSpec } from "./schema";

/**
 * Turns the AI's design spec into the pages of a theme. Every section is drawn by the flexible design
 * ("flex"), which reads what the AI decided: its settings. The same header and footer appear on every page.
 */
export function buildFlexLayout(spec: DesignSpec, themeId: string): ThemeLayoutJson {
  const common = { variant: "flex", density: spec.density, buttonShape: spec.button_shape };
  const section = (type: string, settings: Record<string, unknown>): SectionConfig => ({ id: `${type}-1`, type, settings: { ...common, ...settings } });

  const navbar = section("navbar", {
    layout: spec.header.layout,
    tone: spec.header.tone,
    sticky: spec.header.sticky,
    announcementText: spec.header.announcement,
    links: spec.header.links,
    search: spec.header.search,
    buttons: spec.header.buttons,
    cart: spec.header.cart,
    hasCategories: spec.categories.style !== "none",
    hasPromo: spec.promo.style !== "none",
  });
  const footer = section("footer", { tone: spec.footer.tone, layout: spec.footer.layout, caption: spec.footer.caption });

  const parts: Record<(typeof spec.home_order)[number], SectionConfig> = {
    hero: section("hero", {
      layout: spec.hero.layout,
      background: spec.hero.background,
      imageShape: spec.hero.image_shape,
      align: spec.hero.align,
      badge: spec.hero.badge,
      title: spec.hero.title,
      subtitle: spec.hero.subtitle,
      buttons: spec.hero.buttons,
      showRating: spec.hero.show_rating,
    }),
    categories: section("categories", { style: spec.categories.style, title: spec.categories.title }),
    menu: section("product-grid", {
      columns: spec.menu.columns,
      cards: spec.menu.cards,
      addButton: spec.menu.add_button,
      title: spec.menu.title,
      subtitle: spec.menu.subtitle,
      orderButton: spec.menu.order_button,
    }),
    promo: section("promo", {
      style: spec.promo.style,
      background: spec.promo.background,
      headline: spec.promo.headline,
      text: spec.promo.text,
      code: spec.promo.code,
      button: spec.promo.button,
    }),
  };

  const page = (middle: SectionConfig[]) => [navbar, ...middle, footer];
  return {
    themeId,
    templates: { home: "restaurant-home", product: "restaurant-product", category: "restaurant-category", checkout: "restaurant-checkout" },
    pages: {
      home: page(spec.home_order.map((name) => parts[name])),
      product: page([section("product-detail", {})]),
      checkout: page([section("checkout", {})]),
    },
  };
}

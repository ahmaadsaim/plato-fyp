/** The website texts an owner can reword and restyle from the theme editor. Safe for client code. */
export const EDITABLE_TEXT = {
  navbar: {
    label: "Top bar",
    fields: {
      announcementText: "Announcement",
      categoriesLink: "Categories link",
      menuLink: "Menu link",
      offersLink: "Offers link",
      infoLink: "Info link",
      ctaText: "Order button",
    },
  },
  hero: {
    label: "Hero",
    fields: {
      badge: "Badge",
      title: "Headline",
      subtitle: "Description",
      primaryButtonText: "Main button",
      secondaryButtonText: "Second button",
      reviewCount: "Review count",
      deliveryEstimate: "Delivery time",
      freshText: "Freshness note",
      chefTitle: "Card title",
      chefText: "Card text",
      chefTag: "Card tag",
    },
  },
  categories: {
    label: "Categories",
    fields: { eyebrow: "Small heading", title: "Heading", subtitle: "Description", linkText: "Menu link" },
  },
  "product-grid": {
    label: "Menu",
    fields: { eyebrow: "Small heading", title: "Heading", subtitle: "Description" },
  },
  promo: {
    label: "Offer",
    fields: {
      eyebrow: "Small heading",
      headline: "Heading",
      subtext: "Description",
      promoCode: "Promo code",
      discountLabel: "Discount label",
      buttonText: "Button",
      expiryText: "Small print",
    },
  },
  "product-detail": {
    label: "Dish page",
    fields: {
      backLabel: "Back link",
      optionsTitle: "Options heading",
      notesLabel: "Instructions label",
      addButton: "Add button",
      relatedTitle: "More dishes heading",
    },
  },
  checkout: {
    label: "Checkout",
    fields: {
      title: "Heading",
      subtitle: "Description",
      contactTitle: "Details heading",
      deliveryTitle: "Delivery heading",
      paymentTitle: "Payment heading",
      summaryTitle: "Order heading",
      placeButton: "Order button",
      emptyTitle: "Empty basket message",
      successTitle: "Confirmation heading",
      successText: "Confirmation text",
    },
  },
  footer: {
    label: "Footer",
    fields: {
      caption: "Under the name",
      hoursTitle: "Hours heading",
      navTitle: "Links heading",
      newsletterTitle: "Newsletter heading",
      newsletterSubtitle: "Newsletter text",
      subscribeText: "Subscribe button",
      copyright: "Copyright",
    },
  },
} as const;

/** The pictures an owner can swap from the theme editor: section name, then field and label. */
export const EDITABLE_IMAGES = {
  hero: { image: "Hero picture" },
  promo: { bannerImage: "Offer picture" },
} as const;

export interface TextStyle {
  color?: string;
  /** Percent of the theme's size. */
  size?: number;
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
}

/** One section's overrides: reworded fields, plus `textStyles` keyed by field. */
export type SectionContent = { textStyles?: Record<string, TextStyle> } & Record<string, unknown>;
export type StoreContent = Record<string, SectionContent>;

const MAX_LENGTH = 400;

function cleanStyle(style: unknown): TextStyle | null {
  const { color, size, bold, italic, uppercase } = (style ?? {}) as TextStyle;
  const clean: TextStyle = {};
  if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) clean.color = color;
  if (typeof size === "number" && size >= 50 && size <= 200 && size !== 100) clean.size = size;
  if (typeof bold === "boolean") clean.bold = bold;
  if (italic === true) clean.italic = true;
  if (uppercase === true) clean.uppercase = true;
  return Object.keys(clean).length ? clean : null;
}

/** Keeps only known fields with sensible values. Empty text means "use the theme's". */
export function cleanContent(content: unknown): StoreContent {
  const result: StoreContent = {};
  for (const [section, { fields }] of Object.entries(EDITABLE_TEXT)) {
    const given = (content as StoreContent | undefined)?.[section];
    if (!given) continue;
    const clean: SectionContent = {};
    // A picture is an address from the owner's library, never inline data.
    for (const field of Object.keys((EDITABLE_IMAGES as Record<string, Record<string, string>>)[section] ?? {})) {
      const address = given[field];
      if (typeof address === "string" && /^https?:\/\/\S+$/.test(address) && address.length <= 600) clean[field] = address;
    }
    const styles: Record<string, TextStyle> = {};
    for (const field of Object.keys(fields)) {
      const text = given[field];
      if (typeof text === "string" && text.trim()) clean[field] = text.slice(0, MAX_LENGTH);
      const style = cleanStyle(given.textStyles?.[field]);
      if (style) styles[field] = style;
    }
    if (Object.keys(styles).length) clean.textStyles = styles;
    if (Object.keys(clean).length) result[section] = clean;
  }
  return result;
}

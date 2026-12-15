import { loadTheme } from "@/lib/theme/repository";
import { mergeTheme, type TenantThemeOverrides } from "@/lib/theme/mergeTheme";
import type {
  StorefrontData,
  RestaurantData,
  ProductData,
  CategoryData,
  ThemeConfig,
} from "@/lib/theme/types";
import { applyThemeDraft, getTenantCustomization, type ThemeDraft } from "@/lib/store-config";
import { getStoreMenu, getStoreProfile, type PublishedMenu } from "@/lib/store/repository";
import { demoRestaurant, demoProducts, demoCategories } from "@/storefront/demo/demoData";
import type { StoreConfig, Product, Category } from "@/storefront/types/store";
import defaultStoreJson from "@/storefront/config/default-store.json";

export async function getStorefrontData(
  tenantId: string,
  tenantSlug?: string,
  tenantName?: string,
  themeOverride?: string,
  /** Unsaved theme editor settings, for the preview. */
  draft?: ThemeDraft
): Promise<StorefrontData> {
  const slug = (tenantSlug || tenantId).toLowerCase();

  const stored = await getTenantCustomization(slug);
  const custom = draft ? applyThemeDraft(stored, draft) : stored;
  const selectedThemeId = themeOverride || custom?.themeId || custom?.theme || "modern";

  let baseTheme: ThemeConfig;
  try {
    baseTheme = await loadTheme(selectedThemeId);
  } catch (error) {
    console.warn(
      `[storefrontData] Theme "${selectedThemeId}" not found, falling back to "modern":`,
      error
    );
    baseTheme = await loadTheme("modern");
  }

  const tokenOverrides: Record<string, string> = {};
  if (custom?.primaryColor) tokenOverrides.primary = custom.primaryColor;
  if (custom?.secondaryColor) tokenOverrides.secondary = custom.secondaryColor;
  if (custom?.buttonColor) tokenOverrides.button = custom.buttonColor;
  if (custom?.buttonTextColor) tokenOverrides.buttonText = custom.buttonTextColor;
  if (custom?.cardColor) tokenOverrides.card = custom.cardColor;
  if (custom?.backgroundColor) tokenOverrides.background = custom.backgroundColor;
  if (custom?.textColor) tokenOverrides.text = custom.textColor;

  const fontStyle = custom?.fontStyle;
  const typographyOverrides: Record<string, string> = {};
  if (fontStyle === "serif") {
    typographyOverrides.fontFamily = "Georgia, 'Playfair Display', Cambria, serif";
    typographyOverrides.headingFont = "Georgia, 'Playfair Display', Cambria, serif";
  } else if (fontStyle === "display") {
    typographyOverrides.fontFamily = "'Outfit', 'Montserrat', sans-serif";
    typographyOverrides.headingFont = "'Outfit', 'Montserrat', sans-serif";
  } else if (fontStyle === "geometric") {
    typographyOverrides.fontFamily = "'Plus Jakarta Sans', system-ui, sans-serif";
    typographyOverrides.headingFont = "'Plus Jakarta Sans', system-ui, sans-serif";
  }

  const layoutHomeOverrides: Record<string, unknown> = {};
  if (custom?.headline) {
    layoutHomeOverrides.hero = { title: custom.headline };
  }

  const overrideData = custom?.layoutOverride || {};
  const overrides: TenantThemeOverrides = {
    tokens: {
      colors: {
        ...tokenOverrides,
        ...((custom?.tokensOverride as Record<string, unknown> | undefined)?.colors as Record<string, string> | undefined || {}),
      },
      typography: {
        ...typographyOverrides,
        ...((custom?.tokensOverride as Record<string, unknown> | undefined)?.typography as Record<string, string> | undefined || {}),
      },
      ...((custom?.tokensOverride as Record<string, unknown>) || {}),
    },
    layout: {
      home: {
        ...layoutHomeOverrides,
        ...((overrideData as Record<string, unknown>).home as Record<string, unknown> | undefined || {}),
      },
      ...(overrideData as Record<string, unknown>),
    },
  };

  const finalTheme = mergeTheme(baseTheme, overrides);
  const resolvedName = custom?.name || tenantName || formatNameFromSlug(slug);
  const [profile, menu] = await Promise.all([getStoreProfile(tenantId), getStoreMenu(tenantId)]);

  const restaurant: RestaurantData = {
    id: tenantId,
    name: resolvedName,
    tagline: custom?.headline || custom?.cuisine || demoRestaurant.tagline,
    description: custom?.cuisine ? `Specializing in ${custom.cuisine} prepared fresh daily.` : demoRestaurant.description,
    logo: custom?.logo || demoRestaurant.logo,
    phone: custom?.phone || demoRestaurant.phone,
    email: profile?.email || demoRestaurant.email,
    address: custom?.address
      ? {
          street: custom.address,
          city: profile?.city || "",
          state: "",
          postalCode: "",
          country: profile?.country || "",
        }
      : demoRestaurant.address,
    hours: custom?.hours
      ? {
          weekdays: custom.hours,
          weekends: custom.hours,
        }
      : demoRestaurant.hours,
    rating: demoRestaurant.rating,
    reviewCount: demoRestaurant.reviewCount,
    deliveryTime: demoRestaurant.deliveryTime,
    deliveryFee: demoRestaurant.deliveryFee,
    minimumOrder: demoRestaurant.minimumOrder,
    currency: profile?.currencySymbol || demoRestaurant.currency,
    social: demoRestaurant.social,
  };

  const { products, categories } = toCatalog(menu);

  const storeConfig: StoreConfig = {
    ...(defaultStoreJson as unknown as StoreConfig),
    storeId: slug,
    metadata: {
      ...(defaultStoreJson.metadata as unknown as StoreConfig["metadata"]),
      name: resolvedName,
      tagline: restaurant.tagline,
      description: restaurant.description,
      // The checkout header needs a real image; the sample logo is an emoji.
      logo: /^(https?:|\/|data:)/.test(restaurant.logo) ? restaurant.logo : "",
      contact: {
        phone: restaurant.phone,
        email: restaurant.email,
        address: restaurant.address.street,
        city: restaurant.address.city,
        country: restaurant.address.country,
        // Only a number the owner entered: never send orders to the sample phone.
        whatsapp: (profile?.whatsapp || profile?.phone || "").replace(/[^0-9]/g, ""),
      },
      currency: {
        symbol: restaurant.currency,
        code: profile?.currencyCode || "USD",
        position: "before",
      },
      delivery: { fee: profile?.deliveryFee ?? 0 },
      theme: {
        name: finalTheme.name,
        primaryColor: finalTheme.tokens.colors.primary,
        secondaryColor: finalTheme.tokens.colors.secondary,
        buttonColor: finalTheme.tokens.colors.button || finalTheme.tokens.colors.primary,
        buttonTextColor: finalTheme.tokens.colors.buttonText || "#FFFFFF",
        cardColor: finalTheme.tokens.colors.card || "#FFFFFF",
        backgroundColor: finalTheme.tokens.colors.background || "#FFFFFF",
        textColor: finalTheme.tokens.colors.text || "#111111",
        accentColor: finalTheme.tokens.colors.accent || finalTheme.tokens.colors.primary,
        primaryForeground: finalTheme.tokens.colors.buttonText || "#FFFFFF",
      },
    },
    branches: profile?.address
      ? [{ id: "main", name: `${resolvedName} - Main`, address: profile.address, phone: restaurant.phone, isActive: true }]
      : [],
    // The sample add-ons only make sense with the sample menu.
    ...(menu ? { globalAddOns: [], globalMealOptions: [] } : {}),
    products: products.map((p) => ({ ...p, category: p.categoryId, isAvailable: p.available })) as unknown as Product[],
    categories: categories as unknown as Category[],
  };

  return {
    tenant: {
      id: tenantId,
      name: resolvedName,
      slug,
    },
    theme: finalTheme,
    restaurant,
    products,
    categories,
    storeConfig,
  };
}

export interface StoreCatalog {
  products: ProductData[];
  categories: CategoryData[];
  /** True while the store shows the sample dishes, which cannot be ordered. */
  isSample: boolean;
}

/** The dishes and categories the store sells. The storefront and the till (POS) both read this. */
export async function getStoreCatalog(tenantId: string): Promise<StoreCatalog> {
  return toCatalog(await getStoreMenu(tenantId));
}

function toCatalog(menu: PublishedMenu | null): StoreCatalog {
  if (!menu) return { products: demoProducts, categories: demoCategories, isSample: true };

  const products: ProductData[] = menu.items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    price: item.finalPrice,
    originalPrice: item.finalPrice < item.price ? item.price : undefined,
    categoryId: item.categoryId,
    categoryName: item.category,
    image: item.image,
    available: item.isAvailable,
    featured: item.featured,
    badge: item.badge,
    dietary: item.dietary,
    rating: item.rating,
  }));

  const categories: CategoryData[] = menu.categories.map((category) => {
    const items = products.filter((p) => p.categoryId === category.id);
    // A category has no picture of its own, so it borrows its dishes' photos. All of them are kept
    // in order: if one link is dead the theme moves on to the next instead of showing a blank.
    const photos = [...new Set([category.image, ...items.map((p) => p.image)].filter((src): src is string => !!src))];
    return {
      ...category,
      image: photos[0],
      fallbackImages: photos.slice(1),
      itemCount: items.length,
    };
  });

  return { products, categories, isSample: false };
}

function formatNameFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

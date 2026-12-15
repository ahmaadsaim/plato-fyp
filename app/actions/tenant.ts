"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getStoreAccess, getStoreForPanel, NO_ACCESS } from "@/lib/access/store";
import { getTenantUrl } from "@/lib/platform";
import { createTenantForUser, getTenantBySlugForUser, normalizeThemeSource, updateTenantTheme } from "@/lib/tenant/repository";
import { getTenantCustomization, saveTenantCustomization, type ThemeDraft } from "@/lib/store-config";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import { getStoreMenu, getStoreProfile, saveStoreMenu, StoreValidationError } from "@/lib/store/repository";
import type { StoreMenu } from "@/lib/store/types";
import type { Tenant } from "@/lib/tenant";
import { demoCategories, demoProducts } from "@/storefront/demo/demoData";
import { deleteImageFiles, listImageFiles } from "@/lib/media/repository";
import { canUseTheme } from "@/lib/theme/repository";
import { rememberTheme } from "@/lib/theme/custom";

export interface TenantActionState {
  error?: string;
  success?: boolean;
  tenant?: {
    id: string;
    name: string;
    slug: string;
    url: string;
  };
}

export async function createTenantAction(
  _prevState: TenantActionState | null,
  formData: FormData
): Promise<TenantActionState> {
  const user = await requireUser();
  const name = (formData.get("name") as string)?.trim();
  const rawThemeId = ((formData.get("themeId") || formData.get("theme")) as string)?.trim() || "modern";
  const rawThemeSource = ((formData.get("themeSource") as string)?.trim() || "LOCAL").toUpperCase();

  if (!name) {
    return { error: "Restaurant name is required." };
  }

  if (rawThemeId !== "modern" && !(await canUseTheme(rawThemeId, user.id))) {
    return { error: "That theme is not available to you." };
  }

  try {
    const newTenant = await createTenantForUser(user.id, name, rawThemeId, rawThemeSource);
    if (!newTenant) {
      return { error: "Failed to create restaurant. Please try again." };
    }

    revalidatePath("/dashboard");

    return {
      success: true,
      tenant: {
        id: newTenant.id,
        name: newTenant.name,
        slug: newTenant.slug,
        url: getTenantUrl(newTenant.slug),
      },
    };
  } catch (err) {
    console.warn("[createTenantAction] Database write error:", (err as Error).message);
    return { error: "Failed to create restaurant. Please try again." };
  }
}

/** The fields the Store Details panel saves; every other field of a customization belongs to Theme & Design. */
const DETAIL_FIELDS = ["name", "logo", "logoId", "currency", "cuisine", "phone", "address", "hours", "deliveryFee"];

/** Staff can use what they could use themselves, and what the store's owner can use. */
async function canUseThemeOnStore(themeId: string, userId: string, tenant: Tenant, includeOwnDrafts = false) {
  if (await canUseTheme(themeId, userId, tenant.theme_id, includeOwnDrafts)) return true;
  return userId !== tenant.user_id && canUseTheme(themeId, tenant.user_id, tenant.theme_id);
}

export async function updateTenantThemeAction(
  slug: string,
  themeId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await requireUser();
    const { isValidTheme } = await import("@/lib/theme/repository");
    const valid = await isValidTheme(themeId);
    if (!valid) {
      return { success: false, error: `Invalid theme ID "${themeId}". Theme does not exist.` };
    }

    const tenant = await getStoreForPanel(slug, user.id, "restaurant-theme");
    if (!tenant) {
      return { success: false, error: NO_ACCESS };
    }

    if (!(await canUseThemeOnStore(themeId, user.id, tenant))) {
      return { success: false, error: "That theme is not available to you." };
    }

    await updateTenantTheme(slug, themeId, tenant.user_id, normalizeThemeSource("LOCAL"));
    await saveTenantCustomization(slug, { themeId, theme: themeId, themeSource: "LOCAL" });

    // A theme taken from "Explore themes" now stays on the owner's own list.
    await rememberTheme(tenant.user_id, themeId);
    revalidatePath("/dashboard");
    revalidatePath("/");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    console.error("[updateTenantThemeAction] Error:", err);
    return { success: false, error: "Failed to update theme selection." };
  }
}

export async function saveTenantCustomizationAction(
  slug: string,
  data: {
    name?: string;
    logo?: string;
    logoId?: string;
    currency?: string;
    cuisine?: string;
    phone?: string;
    address?: string;
    hours?: string;
    headline?: string;
    content?: ThemeDraft["content"];
    primaryColor?: string;
    secondaryColor?: string;
    buttonColor?: string;
    buttonTextColor?: string;
    cardColor?: string;
    backgroundColor?: string;
    textColor?: string;
    fontStyle?: string;
    animationOption?: string;
    theme?: string;
    themeId?: string;
    themeSource?: string;
    deliveryFee?: number;
  }
) {
  try {
    const user = await requireUser();
    const access = await getStoreAccess(slug, user.id);
    // Two panels save through here, so each field is checked against the panel it belongs to.
    const changed = Object.entries(data).filter(([, value]) => value !== undefined);
    const allowed = (field: string) => access?.can(DETAIL_FIELDS.includes(field) ? "restaurant-details" : "restaurant-theme");
    if (!access || !(access.can("restaurant-details") || access.can("restaurant-theme")) || !changed.every(([field]) => allowed(field))) {
      return { success: false, error: NO_ACCESS };
    }
    const { tenant } = access;

    const selectedTheme = data.themeId || data.theme || tenant.theme_id || "modern";
    if (selectedTheme) {
      if (!(await canUseThemeOnStore(selectedTheme, user.id, tenant))) {
        return { success: false, error: "That theme is not available to you." };
      }
    }

    await saveTenantCustomization(slug, {
      ...data,
      themeId: selectedTheme,
      theme: selectedTheme,
      themeSource: normalizeThemeSource(data.themeSource || "LOCAL"),
    });
    // A theme taken from "Explore themes" now stays on the owner's own list.
    await rememberTheme(tenant.user_id, selectedTheme);
    revalidatePath("/dashboard");
    revalidatePath("/");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    console.error("[saveTenantCustomizationAction] Error:", err);
    if (err instanceof StoreValidationError) {
      return { success: false, error: err.message };
    }
    return { success: false, error: "Failed to save customization." };
  }
}

/** The store's menu. Until one is saved, the sample dishes the storefront is showing. */
export async function getStoreMenuAction(slug: string) {
  const user = await requireUser();
  const tenant = await getStoreForPanel(slug, user.id, "restaurant-menu");
  if (!tenant) return null;

  const [menu, profile] = await Promise.all([getStoreMenu(tenant.id), getStoreProfile(tenant.id)]);
  // Without a profile the database is unreachable: do not offer samples that could overwrite a real menu.
  if (!profile) return null;

  return {
    isSample: !menu,
    currencySymbol: profile.currencySymbol,
    categories: (menu?.categories ?? demoCategories).map((c) => c.name),
    items:
      menu?.items ??
      demoProducts.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        category: demoCategories.find((c) => c.id === p.categoryId)?.name ?? "",
        image: p.image,
        isAvailable: p.available !== false,
        badge: p.badge,
        dietary: p.dietary,
      })),
  };
}

export async function saveStoreMenuAction(slug: string, menu: StoreMenu) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "restaurant-menu");
    if (!tenant) {
      return { success: false as const, error: NO_ACCESS };
    }

    await saveStoreMenu(tenant.id, menu);
    revalidatePath("/dashboard");
    revalidatePath("/", "layout");

    // Send back the stored rows so new dishes pick up their database IDs.
    const saved = await getStoreMenu(tenant.id);
    // Never answer with an empty list: the next change would save it over the real menu.
    if (!saved) {
      return { success: false as const, error: "Saved, but the menu could not be reloaded. Refresh the page." };
    }
    return { success: true as const, items: saved.items };
  } catch (err) {
    if (err instanceof StoreValidationError) {
      return { success: false as const, error: err.message };
    }
    console.error("[saveStoreMenuAction] Error:", err);
    return { success: false as const, error: "Failed to save the menu." };
  }
}

/** The website as it would look with these unsaved theme settings. Writes nothing. */
export async function previewStorefrontAction(slug: string, draft: ThemeDraft) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "restaurant-theme");
    if (!tenant) return { success: false as const, error: NO_ACCESS };

    if (!(await canUseThemeOnStore(draft.themeId, user.id, tenant, true))) {
      return { success: false as const, error: "That theme is not available to you." };
    }

    const data = await getStorefrontData(tenant.id, tenant.slug, tenant.name, draft.themeId, draft);
    return { success: true as const, data };
  } catch (err) {
    console.error("[previewStorefrontAction] Error:", err);
    return { success: false as const, error: "The preview could not be updated." };
  }
}

export async function getTenantCustomizationAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "restaurant-details", "restaurant-theme");
    if (!tenant) {
      return { success: false, data: null };
    }

    const data = await getTenantCustomization(slug);
    return { success: true, data };
  } catch (err) {
    console.error("[getTenantCustomizationAction] Error:", err);
    return { success: false, data: null };
  }
}

/** Owner only, whatever a role opens. */
export async function deleteTenantAction(
  slug: string,
  passwordAttempt: string
): Promise<{ success: boolean; error?: string }> {
  if (!slug) {
    return { success: false, error: "Restaurant slug is required." };
  }

  if (!passwordAttempt || !passwordAttempt.trim()) {
    return { success: false, error: "Please enter your password to confirm deletion." };
  }

  const user = await requireUser();
  const tenant = await getTenantBySlugForUser(slug, user.id);
  if (!tenant) {
    return { success: false, error: "Tenant not found or not owned by this user." };
  }

  const { verifyUserPassword } = await import("@/lib/auth");
  const isPasswordValid = await verifyUserPassword(user.id, user.email, passwordAttempt.trim());

  if (!isPasswordValid) {
    return {
      success: false,
      error: "Incorrect password. Please verify your credentials and try again.",
    };
  }

  try {
    const { deleteTenantBySlug } = await import("@/lib/tenant/repository");
    const imageFiles = await listImageFiles(tenant.id);
    // Only once the store is really gone, so a failed delete never loses its pictures.
    if (await deleteTenantBySlug(slug, user.id)) await deleteImageFiles(imageFiles);
  } catch (err) {
    console.warn("[deleteTenantAction] DB delete warning:", err);
  }

  revalidatePath("/dashboard");
  revalidatePath("/");

  return { success: true };
}



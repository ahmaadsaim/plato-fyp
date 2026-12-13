import type { CSSProperties } from "react";
import type { CategoryData, ProductData } from "@/lib/theme/types";
import { resolveThemeCssVariables } from "@/lib/theme/resolveTokens";
import { getStoreCatalog, getStorefrontData } from "@/storefront/data/storefrontData";

/** The store's look, as its website shows it: colours, fonts, corners and logo. */
export interface PosBrand {
  name: string;
  /** An image address, or empty when the store has no logo picture. */
  logo: string;
  /** The same `--theme-*` CSS variables the storefront sets. */
  vars: CSSProperties;
  shape?: string;
  headings?: string;
}

export interface PosMenu {
  products: ProductData[];
  categories: CategoryData[];
  /** True while the store shows the sample dishes, which cannot be sold. */
  isSample: boolean;
  symbol: string;
  brand: PosBrand;
}

type StoreRef = { id: string; slug: string; name: string };

function brandOf(store: Awaited<ReturnType<typeof getStorefrontData>>): PosBrand {
  const tokens = store.theme.tokens;
  return {
    name: store.tenant.name,
    logo: store.storeConfig.metadata.logo || "",
    vars: resolveThemeCssVariables(tokens),
    shape: tokens.style?.shape,
    headings: tokens.style?.headings,
  };
}

/** The store's look alone, for the kitchen display. */
export async function loadStoreBrand(tenant: StoreRef): Promise<PosBrand> {
  return brandOf(await getStorefrontData(tenant.id, tenant.slug, tenant.name));
}

/** Everything the till needs: the storefront's menu and the storefront's theme. */
export async function loadPosMenu(tenant: StoreRef): Promise<PosMenu> {
  const [store, catalog] = await Promise.all([getStorefrontData(tenant.id, tenant.slug, tenant.name), getStoreCatalog(tenant.id)]);
  return {
    products: catalog.products,
    categories: catalog.categories,
    isSample: catalog.isSample,
    symbol: store.restaurant.currency || "Rs.",
    brand: brandOf(store),
  };
}

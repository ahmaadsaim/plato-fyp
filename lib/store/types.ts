/** Client-safe shapes for the dashboard's menu and store details screens. */
export type DiscountType = "percentage" | "fixed";

export interface MenuItem {
  /** Database UUID, or a temporary ID for a dish that has not been saved yet. */
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  /** The library image in use; empty when the address was typed by hand. */
  imageId?: string;
  isAvailable?: boolean;
  badge?: string;
  dietary?: string[];
  discountType?: DiscountType;
  discountValue?: number;
}

export interface StoreMenu {
  items: MenuItem[];
  categories: string[];
}

/** An undefined field is left unchanged; an empty string clears it. */
export interface StoreDetails {
  name?: string;
  logo?: string;
  logoId?: string;
  cuisine?: string;
  phone?: string;
  address?: string;
  hours?: string;
  /** "<symbol> <code>", e.g. "Rs. PKR", or just "AED". */
  currency?: string;
  deliveryFee?: number;
}

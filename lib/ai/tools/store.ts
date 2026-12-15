import { pool } from "@/lib/db";
import type { AiTool } from "./types";
import { NO_ARGS } from "./types";

/** The store's own details: address of the website, delivery fee, theme. */
export const storeInfo: AiTool = {
  name: "store_info",
  panel: "restaurant-details",
  description: "The store's basic details: web address, delivery fee, estimated delivery time, theme and whether the menu is saved. Use it for questions about the store's settings.",
  step: "Reading your store details",
  parameters: NO_ARGS,
  async run({ tenantId, storeName }) {
    const { rows } = await pool.query(
      `SELECT t.slug, t.theme_id, s.delivery_fee::float AS delivery_fee, s.delivery_time_min, s.delivery_time_max, s.currency_code, s.menu_saved_at IS NOT NULL AS menu_saved
       FROM tenants t LEFT JOIN store_settings s ON s.tenant_id = t.id WHERE t.id = $1`,
      [tenantId]
    );
    const row = rows[0] ?? {};
    return {
      name: storeName,
      address: row.slug,
      theme: row.theme_id,
      deliveryFee: row.delivery_fee,
      deliveryMinutes: row.delivery_time_min ? `${row.delivery_time_min}-${row.delivery_time_max ?? row.delivery_time_min}` : null,
      currency: row.currency_code?.trim(),
      menuSaved: row.menu_saved,
    };
  },
};

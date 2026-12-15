import { pool } from "@/lib/db";
import type { AiTool } from "./types";

/** The store's dishes with price and availability. */
export const listProducts: AiTool = {
  name: "list_products",
  panel: "restaurant-menu",
  description: "Look up the store's menu items with price, category and whether each is available. Use it for questions about dishes, prices or what is sold out.",
  step: "Looking at your menu",
  parameters: {
    type: "object",
    properties: {
      search: { type: "string", description: "Part of a dish name or category." },
      onlyUnavailable: { type: "boolean", description: "Only items switched off." },
      limit: { type: "integer", minimum: 1, maximum: 30, description: "Default 20." },
    },
    additionalProperties: false,
  },
  async run({ tenantId }, args) {
    const search = typeof args.search === "string" ? `%${args.search.trim()}%` : "%";
    const limit = Math.min(30, Math.max(1, Math.floor(Number(args.limit)) || 20));
    const { rows } = await pool.query(
      `SELECT p.name, p.price::float AS price, p.is_available AS available, c.name AS category
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.tenant_id = $1 AND (p.name ILIKE $2 OR c.name ILIKE $2) AND ($3::boolean IS NOT TRUE OR p.is_available = FALSE)
       ORDER BY c.name NULLS LAST, p.name LIMIT $4`,
      [tenantId, search, args.onlyUnavailable === true, limit]
    );
    const total = await pool.query("SELECT COUNT(*)::int AS count FROM products WHERE tenant_id = $1", [tenantId]);
    return { totalOnMenu: total.rows[0].count, shown: rows.length, items: rows };
  },
};

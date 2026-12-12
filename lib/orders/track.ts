import { pool } from "@/lib/db";
import type { OrderStatus } from "./repository";

/** What the customer's tracking page, receipt and emails show. Nothing here is private to the owner. */
export interface TrackedOrder {
  id: string;
  token: string;
  number: number;
  status: OrderStatus;
  createdAt: string;
  paymentMethod: string;
  paymentStatus: string;
  customerName: string;
  customerEmail: string;
  address: string;
  currency: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: { name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  store: { id: string; slug: string; name: string; phone: string; symbol: string };
  etaMin: number | null;
  etaMax: number | null;
  /** When each stage was reached. */
  history: { status: OrderStatus; at: string }[];
}

async function load(where: string, value: string): Promise<TrackedOrder | null> {
  const { rows } = await pool.query(
    `SELECT o.*, t.slug, t.name AS store_name, s.phone AS store_phone, s.currency_symbol, s.delivery_time_min, s.delivery_time_max,
            COALESCE((SELECT json_agg(json_build_object('name', i.product_name, 'quantity', i.quantity, 'unitPrice', i.unit_price, 'lineTotal', i.line_total)
                      ORDER BY i.product_name) FROM order_items i WHERE i.order_id = o.id), '[]') AS items,
            COALESCE((SELECT json_agg(json_build_object('status', h.status, 'at', h.created_at) ORDER BY h.id)
                      FROM order_status_history h WHERE h.order_id = o.id), '[]') AS history
     FROM orders o
     JOIN tenants t ON t.id = o.tenant_id
     LEFT JOIN store_settings s ON s.tenant_id = o.tenant_id
     WHERE ${where} = $1`,
    [value]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    token: row.track_token,
    number: Number(row.order_number),
    status: row.status,
    createdAt: row.created_at.toISOString(),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    customerName: row.customer_name,
    customerEmail: row.customer_email ?? "",
    address: [row.delivery_address, row.delivery_city].filter(Boolean).join(", "),
    currency: row.currency_code.trim(),
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    items: row.items.map((i: TrackedOrder["items"][number]) => ({ ...i, unitPrice: Number(i.unitPrice), lineTotal: Number(i.lineTotal) })),
    store: { id: row.tenant_id, slug: row.slug, name: row.store_name, phone: row.store_phone ?? "", symbol: row.currency_symbol ?? row.currency_code.trim() },
    etaMin: row.delivery_time_min,
    etaMax: row.delivery_time_max,
    history: row.history.map((h: { status: OrderStatus; at: string }) => ({ status: h.status, at: new Date(h.at).toISOString() })),
  };
}

export const getTrackedOrder = (token: string) => (/^[0-9a-f]{32}$/.test(token) ? load("o.track_token", token) : Promise.resolve(null));
export const getTrackedOrderById = (id: string) => load("o.id", id);

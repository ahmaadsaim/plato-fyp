import { pool } from "@/lib/db";
import { ORDER_CHANNEL } from "./events";
import { EMAILED_STATUSES, emailOrder } from "./emails";

/** Lets any open Sales panel for this store know its orders changed. */
async function announce(tenantId: string, orderId: string) {
  await pool.query("SELECT pg_notify($1, $2)", [ORDER_CHANNEL, `${tenantId}:${orderId}`]).catch(() => {});
}

export class OrderError extends Error {}

export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderInput {
  customer: { name: string; phone: string; email?: string; address: string; city: string; instructions?: string };
  items: { productId: string; quantity: number; instructions?: string }[];
  paymentMethod: "cod" | "card" | "whatsapp";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");
const money = (n: number) => Math.round(n * 100) / 100;

/**
 * Saves an order placed on a storefront. Prices come from the database, never from the browser,
 * so a changed cart cannot make a dish cheaper.
 */
export async function placeOrder(tenantId: string, input: OrderInput): Promise<{ orderNumber: number; token: string }> {
  const name = text(input.customer?.name, 80);
  const phone = text(input.customer?.phone, 30);
  const address = text(input.customer?.address, 200);
  if (name.length < 2) throw new OrderError("Please enter your name.");
  if (phone.replace(/\D/g, "").length < 7) throw new OrderError("Please enter a phone number we can reach you on.");
  if (address.length < 3) throw new OrderError("Please enter your delivery address.");
  const email = text(input.customer?.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new OrderError("Please enter a valid email. We send your receipt and tracking link there.");
  if (!["cod", "card", "whatsapp"].includes(input.paymentMethod)) throw new OrderError("Choose how you will pay.");

  const wanted = new Map<string, { quantity: number; instructions?: string }>();
  for (const item of (Array.isArray(input.items) ? input.items : []).slice(0, 60)) {
    const id = String(item.productId);
    const quantity = Math.floor(Number(item.quantity));
    if (!UUID.test(id) || !(quantity >= 1 && quantity <= 99)) continue;
    const existing = wanted.get(id);
    wanted.set(id, { quantity: Math.min(99, (existing?.quantity ?? 0) + quantity), instructions: text(item.instructions, 200) || existing?.instructions });
  }
  if (wanted.size === 0) throw new OrderError("Your basket has nothing from this store's menu. Add a dish and try again.");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const products = await client.query<{ id: string; name: string; final_price: string; is_available: boolean }>(
      `SELECT id, name, final_price, is_available FROM storefront_products WHERE tenant_id = $1 AND id = ANY($2::uuid[])`,
      [tenantId, [...wanted.keys()]]
    );
    if (products.rowCount !== wanted.size) throw new OrderError("Some dishes in your basket are no longer on the menu.");
    const unavailable = products.rows.find((p) => !p.is_available);
    if (unavailable) throw new OrderError(`${unavailable.name} is sold out right now. Please remove it and try again.`);

    const settings = await client.query<{ currency_code: string; delivery_fee: string }>(
      "SELECT currency_code, delivery_fee FROM store_settings WHERE tenant_id = $1",
      [tenantId]
    );
    const currency = settings.rows[0]?.currency_code?.trim() || "PKR";
    const deliveryFee = money(Number(settings.rows[0]?.delivery_fee ?? 0));

    const lines = products.rows.map((p) => {
      const { quantity, instructions } = wanted.get(p.id)!;
      const unit = money(Number(p.final_price));
      return { id: p.id, name: p.name, unit, quantity, total: money(unit * quantity), instructions };
    });
    const subtotal = money(lines.reduce((sum, l) => sum + l.total, 0));

    const order = await client.query<{ id: string; order_number: string; track_token: string }>(
      `INSERT INTO orders (tenant_id, customer_name, customer_phone, customer_email, delivery_address, delivery_city, instructions,
                           fulfilment_type, payment_method, currency_code, subtotal, delivery_fee, total)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'delivery', $8, $9, $10, $11, $12)
       RETURNING id, order_number, track_token`,
      [tenantId, name, phone, email, address, text(input.customer.city, 80) || null,
       text(input.customer.instructions, 300) || null, input.paymentMethod, currency, subtotal, deliveryFee, money(subtotal + deliveryFee)]
    );
    for (const line of lines) {
      await client.query(
        `INSERT INTO order_items (tenant_id, order_id, product_id, product_name, unit_price, quantity, line_total, instructions)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [tenantId, order.rows[0].id, line.id, line.name, line.unit, line.quantity, line.total, line.instructions || null]
      );
    }
    await client.query("COMMIT");
    void announce(tenantId, order.rows[0].id);
    void emailOrder(order.rows[0].id, "received");
    return { orderNumber: Number(order.rows[0].order_number), token: order.rows[0].track_token };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof OrderError) throw error;
    console.error("[orders] could not save order:", (error as Error).message);
    throw new OrderError("We could not place your order. Please try again.");
  } finally {
    client.release();
  }
}

export interface SaleOrder {
  id: string;
  number: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  address: string;
  instructions: string;
  currency: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  items: { name: string; quantity: number; unitPrice: number; lineTotal: number; instructions?: string }[];
}

export interface SalesData {
  currency: string;
  symbol: string;
  revenue: number;
  orderCount: number;
  average: number;
  waiting: number;
  today: { revenue: number; orders: number };
  /** The last 7 days, oldest first. */
  days: { date: string; label: string; revenue: number; orders: number }[];
  orders: SaleOrder[];
}

/** What the Sales panel shows. Cancelled orders are not counted as sales. */
export async function getSales(tenantId: string): Promise<SalesData> {
  const [settings, orders, days] = await Promise.all([
    pool.query<{ currency_code: string; currency_symbol: string; timezone: string }>(
      "SELECT currency_code, currency_symbol, timezone FROM store_settings WHERE tenant_id = $1",
      [tenantId]
    ),
    pool.query(
      `SELECT o.*, COALESCE(json_agg(json_build_object('name', i.product_name, 'quantity', i.quantity, 'unitPrice', i.unit_price,
                'lineTotal', i.line_total, 'instructions', i.instructions) ORDER BY i.product_name) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
       FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
       WHERE o.tenant_id = $1 GROUP BY o.id ORDER BY o.created_at DESC LIMIT 200`,
      [tenantId]
    ),
    pool.query<{ day: string; revenue: string; orders: string }>(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
              COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'), 0) AS revenue,
              COUNT(o.id) FILTER (WHERE o.status <> 'cancelled') AS orders
       FROM generate_series(current_date - 6, current_date, interval '1 day') AS d(day)
       LEFT JOIN orders o ON o.tenant_id = $1 AND o.created_at::date = d.day::date
       GROUP BY d.day ORDER BY d.day`,
      [tenantId]
    ),
  ]);

  const list: SaleOrder[] = orders.rows.map((row) => ({
    id: row.id,
    number: Number(row.order_number),
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    address: [row.delivery_address, row.delivery_city].filter(Boolean).join(", "),
    instructions: row.instructions ?? "",
    currency: row.currency_code.trim(),
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    createdAt: row.created_at.toISOString(),
    items: row.items.map((i: SaleOrder["items"][number]) => ({ ...i, unitPrice: Number(i.unitPrice), lineTotal: Number(i.lineTotal) })),
  }));

  const counted = list.filter((o) => o.status !== "cancelled");
  const revenue = counted.reduce((sum, o) => sum + o.total, 0);
  const series = days.rows.map((d) => ({
    date: d.day,
    label: new Date(`${d.day}T12:00:00`).toLocaleDateString("en", { weekday: "short" }),
    revenue: Number(d.revenue),
    orders: Number(d.orders),
  }));
  const today = series[series.length - 1] ?? { revenue: 0, orders: 0 };

  return {
    currency: settings.rows[0]?.currency_code?.trim() || "PKR",
    symbol: settings.rows[0]?.currency_symbol || "Rs.",
    revenue,
    orderCount: counted.length,
    average: counted.length ? revenue / counted.length : 0,
    waiting: list.filter((o) => o.status === "pending").length,
    today: { revenue: today.revenue, orders: today.orders },
    days: series,
    orders: list,
  };
}

export async function setOrderStatus(tenantId: string, orderId: string, status: OrderStatus) {
  if (!ORDER_STATUSES.includes(status)) throw new OrderError("Unknown status.");
  const before = await pool.query<{ status: OrderStatus }>("SELECT status FROM orders WHERE id = $1 AND tenant_id = $2", [orderId, tenantId]);
  const done = await pool.query(
    `UPDATE orders SET status = $3,
            payment_status = CASE WHEN $3 = 'completed' AND payment_method = 'cod' AND payment_status = 'unpaid' THEN 'paid' ELSE payment_status END
     WHERE id = $1 AND tenant_id = $2`,
    [orderId, tenantId, status]
  );
  if (!done.rowCount) throw new OrderError("Order not found.");
  void announce(tenantId, orderId);
  if (before.rows[0]?.status !== status && EMAILED_STATUSES.includes(status)) void emailOrder(orderId, status);
}

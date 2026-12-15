import { getOrders, ORDER_STATUSES, type OrderStatus } from "@/lib/orders/repository";
import { shorten, type AiTool } from "./types";

const OPEN: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"];

/** Lists the store's orders, by default the ones that are not finished yet. */
export const listOrders: AiTool = {
  name: "list_orders",
  panel: "orders",
  description:
    "List the store's orders. Use it for questions like 'which orders are not completed', 'any new orders', 'what did Ali order' or 'show cancelled orders'. Newest first.",
  step: "Checking your orders",
  parameters: {
    type: "object",
    properties: {
      status: {
        type: "string",
        enum: ["open", "all", ...ORDER_STATUSES],
        description: "open = not completed and not cancelled (default). Or one exact status, or all.",
      },
      customer: { type: "string", description: "Part of the customer's name or phone, to find one person's orders." },
      limit: { type: "integer", minimum: 1, maximum: 15, description: "How many to return (default 10)." },
    },
    additionalProperties: false,
  },
  card: (output) => ({
    type: "orders",
    symbol: output.currency,
    total: output.totalMatching,
    orders: output.orders.map((o: { number: number; status: string; customer: string; total: number; placed: string; items: string }) => ({
      number: o.number, status: o.status, customer: o.customer, total: o.total, placed: o.placed, items: o.items,
    })),
  }),
  async run({ tenantId }, args) {
    const sales = await getOrders(tenantId);
    const status = typeof args.status === "string" ? args.status : "open";
    const who = typeof args.customer === "string" ? args.customer.toLowerCase().trim() : "";
    const limit = Math.min(15, Math.max(1, Math.floor(Number(args.limit)) || 10));

    const matches = sales.orders.filter((order) => {
      if (status === "open" && !OPEN.includes(order.status)) return false;
      if (status !== "open" && status !== "all" && order.status !== status) return false;
      return !who || order.customerName.toLowerCase().includes(who) || order.customerPhone.includes(who);
    });

    return {
      currency: sales.symbol,
      totalMatching: matches.length,
      shown: Math.min(limit, matches.length),
      orders: matches.slice(0, limit).map((order) => ({
        number: order.number,
        status: order.status,
        placed: order.createdAt,
        customer: order.customerName,
        phone: order.customerPhone,
        total: order.total,
        payment: `${order.paymentMethod} (${order.paymentStatus})`,
        items: shorten(order.items.map((item) => `${item.quantity}x ${item.name}`).join(", "), 140),
      })),
    };
  },
};

import { Banknote, CreditCard, MessageCircle } from "lucide-react";
import type { OrderStatus, SaleOrder } from "@/lib/orders/repository";

/** How each stage is named on the Orders panel and the kitchen screen. */
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "New",
  confirmed: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "On the way",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const STATUS_PILL: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  preparing: "bg-violet-100 text-violet-800",
  ready: "bg-indigo-100 text-indigo-800",
  out_for_delivery: "bg-blue-100 text-blue-800",
  completed: "bg-lime-100 text-lime-800",
  cancelled: "bg-zinc-200 text-zinc-600",
};

/** The next stage of an order and the button that moves it there. Pickup orders skip delivery. */
export function nextStep(order: Pick<SaleOrder, "status" | "fulfilment">): { status: OrderStatus; action: string } | null {
  switch (order.status) {
    case "pending":
      return { status: "confirmed", action: "Accept order" };
    case "confirmed":
      return { status: "preparing", action: "Start preparing" };
    case "preparing":
      return { status: "ready", action: "Mark ready" };
    case "ready":
      return order.fulfilment === "pickup"
        ? { status: "completed", action: "Mark collected" }
        : { status: "out_for_delivery", action: "Out for delivery" };
    case "out_for_delivery":
      return { status: "completed", action: "Mark completed" };
    default:
      return null;
  }
}

export const isOpen = (order: Pick<SaleOrder, "status">) => order.status !== "completed" && order.status !== "cancelled";

export function paymentOf(order: Pick<SaleOrder, "paymentMethod" | "source">) {
  if (order.paymentMethod === "card") return { label: "Card", Icon: CreditCard };
  if (order.paymentMethod === "whatsapp") return { label: "WhatsApp order", Icon: MessageCircle };
  return { label: order.source === "pos" ? "Cash" : "Cash on delivery", Icon: Banknote };
}

export function ago(iso: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short" });
}

export const formatMoney = (symbol: string, n: number) => `${symbol} ${n.toLocaleString("en", { maximumFractionDigits: 2 })}`;

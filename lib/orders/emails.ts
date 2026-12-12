import { getTenantUrl } from "@/lib/platform";
import { sendMail } from "@/lib/mail";
import { getTrackedOrderById, type TrackedOrder } from "./track";
import type { OrderStatus } from "./repository";

/** The emails a customer gets, and what they say. Other stages show on the tracking page only. */
const MESSAGES: Partial<Record<OrderStatus | "received", { subject: string; headline: string; body: string }>> = {
  received: { subject: "We got your order", headline: "Thanks, we got your order", body: "The restaurant will confirm it shortly. You can follow it live on the tracking page." },
  confirmed: { subject: "Your order was accepted", headline: "Your order was accepted", body: "The kitchen is on it. Follow each step live on the tracking page." },
  out_for_delivery: { subject: "Your order is on the way", headline: "Your order is on the way", body: "It left the restaurant and is heading to you." },
  completed: { subject: "Enjoy your meal", headline: "Your order is complete", body: "Thank you for ordering. We hope you enjoy it!" },
  cancelled: { subject: "Your order was cancelled", headline: "Your order was cancelled", body: "The restaurant could not complete this order. If you paid, contact the restaurant about a refund." },
};

const esc = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The address of the customer's live tracking page. */
export const trackingUrl = (order: Pick<TrackedOrder, "token" | "store">) => `${getTenantUrl(order.store.slug)}/order/${order.token}`;

/** Sends one email about an order, if the customer left an address. Never throws. */
export async function emailOrder(orderId: string, kind: keyof typeof MESSAGES) {
  try {
    const message = MESSAGES[kind];
    const order = await getTrackedOrderById(orderId);
    if (!message || !order?.customerEmail) return;

    const money = (n: number) => `${order.store.symbol} ${n.toLocaleString("en", { maximumFractionDigits: 2 })}`;
    const link = trackingUrl(order);
    const rows = order.items
      .map((i) => `<tr><td style="padding:6px 0">${i.quantity} × ${esc(i.name)}</td><td style="padding:6px 0;text-align:right">${money(i.lineTotal)}</td></tr>`)
      .join("");

    const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
<div style="max-width:520px;margin:0 auto;padding:24px">
  <p style="margin:0 0 12px;font-size:13px;color:#71717a">${esc(order.store.name)}</p>
  <div style="background:#fff;border-radius:16px;padding:28px">
    <h1 style="margin:0 0 8px;font-size:22px">${esc(message.headline)}</h1>
    <p style="margin:0 0 20px;color:#52525b;line-height:1.5">${esc(message.body)}</p>
    <p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px">Track your order</a></p>
    <p style="margin:0 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#a1a1aa">Order #${order.number}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px dashed #d4d4d8;border-bottom:1px dashed #d4d4d8">${rows}</table>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px">
      <tr><td style="padding:3px 0;color:#71717a">Subtotal</td><td style="text-align:right">${money(order.subtotal)}</td></tr>
      <tr><td style="padding:3px 0;color:#71717a">Delivery</td><td style="text-align:right">${order.deliveryFee ? money(order.deliveryFee) : "Free"}</td></tr>
      <tr><td style="padding:6px 0;font-weight:bold;font-size:16px">Total</td><td style="text-align:right;font-weight:bold;font-size:16px">${money(order.total)}</td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:13px;color:#71717a">Delivering to ${esc(order.address)}</p>
  </div>
  <p style="margin:16px 0 0;font-size:12px;color:#a1a1aa;text-align:center">Or open this link: ${link}</p>
</div></body></html>`;

    const text = `${message.headline}\n\n${message.body}\n\nOrder #${order.number}\n${order.items.map((i) => `${i.quantity} x ${i.name}  ${money(i.lineTotal)}`).join("\n")}\nTotal: ${money(order.total)}\n\nTrack your order: ${link}`;
    await sendMail({ to: order.customerEmail, subject: `${message.subject} · ${order.store.name} #${order.number}`, html, text }, order.store);
  } catch (error) {
    console.error("[orders] email failed:", (error as Error).message);
  }
}

export const EMAILED_STATUSES: OrderStatus[] = ["confirmed", "out_for_delivery", "completed", "cancelled"];

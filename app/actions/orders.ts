"use server";

import { requireUser } from "@/lib/auth";
import { getStoreAccess, getStoreForPanel, NO_ACCESS } from "@/lib/access/store";
import { getTenantBySlug } from "@/lib/tenant/repository";
import { nextStep } from "@/components/platform/orders/orderFlow";
import { getTrackedOrder } from "@/lib/orders/track";
import { loadPosMenu, loadStoreBrand } from "@/lib/orders/posMenu";
import {
  getOrders,
  getSales,
  OrderError,
  placeOrder,
  placePosOrder,
  setOrderStatus,
  type OrderInput,
  type OrdersData,
  type OrderStatus,
  type PosOrderInput,
} from "@/lib/orders/repository";

function kitchenTickets(data: OrdersData): OrdersData {
  return {
    ...data,
    orders: data.orders
      .filter((order) => order.status !== "completed" && order.status !== "cancelled")
      .map((order) => ({
        ...order,
        customerPhone: "",
        address: "",
        subtotal: 0,
        deliveryFee: 0,
        total: 0,
        items: order.items.map((item) => ({ ...item, unitPrice: 0, lineTotal: 0 })),
      })),
  };
}

/** Called by a store's checkout. Anyone can place an order; the store is found by its address. */
export async function placeOrderAction(slug: string, input: OrderInput) {
  try {
    const tenant = await getTenantBySlug(String(slug).toLowerCase());
    if (!tenant) return { success: false as const, error: "This store could not be found." };
    const { orderNumber, token } = await placeOrder(tenant.id, input);
    return { success: true as const, orderNumber, token };
  } catch (error) {
    if (error instanceof OrderError) return { success: false as const, error: error.message };
    console.error("[orders]", error);
    return { success: false as const, error: "We could not place your order. Please try again." };
  }
}

/** The store's sales, orders and weekly totals. */
export async function getSalesAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "sales");
    if (!tenant) return { success: false as const, error: NO_ACCESS };
    return { success: true as const, data: await getSales(tenant.id) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "Your sales could not be loaded." };
  }
}

/** The store's recent orders, for the Orders panel and the kitchen screen. */
export async function getOrdersAction(slug: string) {
  try {
    const user = await requireUser();
    const access = await getStoreAccess(slug, user.id);
    if (!access || !(access.can("orders") || access.can("kds"))) return { success: false as const, error: NO_ACCESS };
    const data = await getOrders(access.tenant.id);
    // The kitchen alone gets its open tickets, without customers' contact details or money.
    return { success: true as const, data: access.can("orders") ? data : kitchenTickets(data) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "Your orders could not be loaded." };
  }
}

/** The menu the till sells: the very same dishes and prices as the online store. */
export async function getPosMenuAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "pos");
    if (!tenant) return { success: false as const, error: NO_ACCESS };
    return { success: true as const, ...(await loadPosMenu(tenant)) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "The menu could not be loaded." };
  }
}

/** The store's colours, fonts and logo, for the kitchen display. */
export async function getStoreBrandAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "kds", "pos");
    if (!tenant) return { success: false as const, error: NO_ACCESS };
    return { success: true as const, brand: await loadStoreBrand(tenant) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "The store's look could not be loaded." };
  }
}

/** Rings up an order on the till. */
export async function placePosOrderAction(slug: string, input: PosOrderInput) {
  try {
    const user = await requireUser();
    const tenant = await getStoreForPanel(slug, user.id, "pos");
    if (!tenant) return { success: false as const, error: NO_ACCESS };
    const { orderNumber, total } = await placePosOrder(tenant.id, input);
    return { success: true as const, orderNumber, total };
  } catch (error) {
    if (error instanceof OrderError) return { success: false as const, error: error.message };
    console.error("[orders]", error);
    return { success: false as const, error: "The order could not be saved. Please try again." };
  }
}

export async function updateOrderStatusAction(slug: string, orderId: string, status: OrderStatus) {
  try {
    const user = await requireUser();
    const access = await getStoreAccess(slug, user.id);
    if (!access || !(access.can("orders") || access.can("kds"))) return { success: false as const, error: NO_ACCESS };
    // The kitchen display only moves open tickets to their next stage; cancelling or reopening belongs to Orders.
    if (!access.can("orders")) {
      const ticket = (await getOrders(access.tenant.id)).orders.find((order) => order.id === orderId);
      if (!ticket || nextStep(ticket)?.status !== status) return { success: false as const, error: "This ticket can't be moved there. It may have changed on another screen." };
    }
    await setOrderStatus(access.tenant.id, orderId, status);
    return { success: true as const };
  } catch (error) {
    if (error instanceof OrderError) return { success: false as const, error: error.message };
    console.error("[orders]", error);
    return { success: false as const, error: "The order could not be updated." };
  }
}

/** The customer's own order, found by its long private address. */
export async function getTrackAction(token: string) {
  const order = await getTrackedOrder(String(token));
  return order ? { success: true as const, order } : { success: false as const };
}

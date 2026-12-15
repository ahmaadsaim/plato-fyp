"use server";

import { requireUser } from "@/lib/auth";
import { getTenantBySlug, getTenantBySlugForUser } from "@/lib/tenant/repository";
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
  type OrderStatus,
  type PosOrderInput,
} from "@/lib/orders/repository";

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

/** The owner's sales, orders and weekly totals. */
export async function getSalesAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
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
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
    return { success: true as const, data: await getOrders(tenant.id) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "Your orders could not be loaded." };
  }
}

/** The menu the till sells: the very same dishes and prices as the online store. */
export async function getPosMenuAction(slug: string) {
  try {
    const user = await requireUser();
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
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
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
    return { success: true as const, brand: await loadStoreBrand(tenant) };
  } catch (error) {
    console.error("[orders]", error);
    return { success: false as const, error: "The store's look could not be loaded." };
  }
}

/** Rings up an order on the till. Only the store's owner can use it. */
export async function placePosOrderAction(slug: string, input: PosOrderInput) {
  try {
    const user = await requireUser();
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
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
    const tenant = await getTenantBySlugForUser(slug, user.id);
    if (!tenant) return { success: false as const, error: "Store not found." };
    await setOrderStatus(tenant.id, orderId, status);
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

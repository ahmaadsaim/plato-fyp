"use server";

import { requireUser } from "@/lib/auth";
import { getTenantBySlug, getTenantBySlugForUser } from "@/lib/tenant/repository";
import { getSales, OrderError, placeOrder, setOrderStatus, type OrderInput, type OrderStatus } from "@/lib/orders/repository";

/** Called by a store's checkout. Anyone can place an order; the store is found by its address. */
export async function placeOrderAction(slug: string, input: OrderInput) {
  try {
    const tenant = await getTenantBySlug(String(slug).toLowerCase());
    if (!tenant) return { success: false as const, error: "This store could not be found." };
    const { orderNumber } = await placeOrder(tenant.id, input);
    return { success: true as const, orderNumber };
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

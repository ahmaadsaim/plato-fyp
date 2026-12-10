"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderCustomerInfo } from "@/storefront/types/store";
import { useStore } from "@/storefront/context/StoreContext";
import { useStoreHref } from "@/storefront/PageContext";
import { placeOrderAction } from "@/app/actions/orders";

export type PaymentMethod = "cod" | "card" | "whatsapp";

/** Everything the checkout page does, so each theme can draw it its own way. */
export function useCheckout() {
  const router = useRouter();
  const href = useStoreHref();
  const { config, cartItems, cartSubtotal, deliveryFee, cartTotal, formatPrice, clearCart, selectedBranch } = useStore();

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedTotal, setPlacedTotal] = useState(0);
  const [orderNumber, setOrderNumber] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<OrderCustomerInfo>({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: config.metadata?.contact?.city || "",
    instructions: "",
  });

  const metadata = config.metadata;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);

    // Save the order for the store owner first. The sample store (no real address) has nowhere to save to.
    let trackToken: string | null = null;
    const slug = config.storeId;
    if (slug && slug !== "default") {
      const saved = await placeOrderAction(slug, {
        customer: formData,
        items: cartItems.map((item) => ({ productId: String(item.productId), quantity: item.quantity, instructions: item.instructions })),
        paymentMethod,
      });
      if (!saved.success) {
        setError(saved.error);
        setIsSubmitting(false);
        return;
      }
      setOrderNumber(saved.orderNumber);
      trackToken = saved.token;
    }
    // The basket is emptied below, so keep what was ordered for the confirmation.
    setPlacedTotal(cartTotal);

    // If WhatsApp payment/order method is selected
    if (paymentMethod === "whatsapp" && metadata?.contact?.whatsapp) {
      const itemsList = cartItems
        .map(
          (item) =>
            `• ${item.quantity}x ${item.name} (${formatPrice(item.totalPrice || item.price)})${
              item.selectedAddOns?.length ? ` + ${item.selectedAddOns.join(", ")}` : ""
            }`
        )
        .join("\n");

      const message = `*New Order for ${metadata.name}*\n\n*Customer Details:*\nName: ${formData.name}\nPhone: ${formData.phone}\nAddress: ${formData.address}, ${formData.city}\nNotes: ${formData.instructions || "None"}\n\n*Items:*\n${itemsList}\n\n*Subtotal:* ${formatPrice(cartSubtotal)}\n*Delivery Fee:* ${formatPrice(deliveryFee)}\n*Total:* ${formatPrice(cartTotal)}\n*Payment:* WhatsApp Order`;

      const whatsappUrl = `https://wa.me/${metadata.contact.whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
      clearCart();
      window.open(whatsappUrl, "_blank");
      setIsSubmitting(false);
      setOrderPlaced(true);
      if (trackToken) router.push(href(`/order/${trackToken}`));
      return;
    }

    setIsSubmitting(false);
    setOrderPlaced(true);
    clearCart();

    // Real orders go straight to their live tracking page; the sample store returns to its menu.
    setTimeout(() => router.push(trackToken ? href(`/order/${trackToken}`) : href("/")), trackToken ? 0 : 6000);
  };

  return {
    metadata,
    cartItems,
    itemCount: cartItems.reduce((total, item) => total + item.quantity, 0),
    cartSubtotal,
    deliveryFee,
    cartTotal,
    formatPrice,
    formData,
    handleInputChange,
    paymentMethod,
    setPaymentMethod,
    hasWhatsapp: !!metadata?.contact?.whatsapp,
    isSubmitting,
    orderPlaced,
    orderNumber,
    placedTotal,
    error,
    handlePlaceOrder,
    homeHref: href("/"),
  };
}

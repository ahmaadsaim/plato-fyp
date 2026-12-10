"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderCustomerInfo } from "@/storefront/types/store";
import { useStore } from "@/storefront/context/StoreContext";
import { useStoreHref } from "@/storefront/PageContext";

export type PaymentMethod = "cod" | "card" | "whatsapp";

/** Everything the checkout page does, so each theme can draw it its own way. */
export function useCheckout() {
  const router = useRouter();
  const href = useStoreHref();
  const { config, cartItems, cartSubtotal, deliveryFee, cartTotal, formatPrice, clearCart, selectedBranch } = useStore();

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    setIsSubmitting(true);

    const orderPayload = {
      orderId: `ORD-${Date.now().toString().slice(-6)}`,
      storeId: config.storeId || "default",
      customer: formData,
      branch: selectedBranch,
      items: cartItems,
      subtotal: cartSubtotal,
      deliveryFee,
      total: cartTotal,
      paymentMethod,
      createdAt: new Date().toISOString(),
    };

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
      setOrderPlaced(true);
      return;
    }

    // Standard order submission
    try {
      const apiEndpoint = process.env.NEXT_PUBLIC_SAAS_API_URL;
      if (apiEndpoint) {
        await fetch(`${apiEndpoint}/api/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderPayload),
        });
      }
    } catch (err) {
      console.warn("Order webhook call failed, proceeding to confirmation:", err);
    }

    setIsSubmitting(false);
    setOrderPlaced(true);
    clearCart();

    setTimeout(() => {
      router.push(href("/"));
    }, 3500);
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
    handlePlaceOrder,
    homeHref: href("/"),
  };
}

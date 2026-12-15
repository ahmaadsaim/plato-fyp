"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Check, Plus, ShoppingBag, X } from "lucide-react";
import type { PublicAssistant } from "@/lib/store/assistantSettings";
import type { Product } from "@/storefront/types/store";
import { useStore } from "@/storefront/context/StoreContext";
import { useStoreHref } from "@/storefront/PageContext";
import { bodyFont, c, headingFont, Photo } from "@/storefront/designs/shared";
import { AssistantIcon } from "./AssistantIcon";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  productIds?: string[];
  /** A failed request, shown to the customer but never sent back as part of the conversation. */
  failed?: boolean;
}

const STARTERS = ["What are your best sellers?", "Suggest something for me", "What is on offer?"];

/** Kept for this browser tab, so opening a dish's page does not lose the conversation. */
const storageKey = (store: string) => `assistant_${store}`;

function readChat(store: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(store)) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/** The chat button in the corner of a store's website, and the conversation it opens. */
export function StoreAssistant({ assistant }: { assistant: PublicAssistant }) {
  const { config, cartItems, cartSubtotal, formatPrice, setCartOpen } = useStore();
  const router = useRouter();
  const href = useStoreHref();
  const store = config.storeId ?? "";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => readChat(store));
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(store), JSON.stringify(messages.slice(-30)));
    } catch {}
  }, [messages, store]);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end" });
  }, [open, messages, waiting]);

  const close = () => {
    setOpen(false);
    // The button is hidden while the chat is open, so wait until it is back.
    requestAnimationFrame(() => launcher.current?.focus());
  };

  const ask = async (question: string) => {
    const message = question.trim();
    if (!message || waiting) return;
    const history = messages.filter((m) => !m.failed).slice(-8).map(({ role, text }) => ({ role, text }));
    setMessages((now) => [...now, { role: "user", text: message }]);
    setInput("");
    setWaiting(true);
    let answer: ChatMessage;
    try {
      const response = await fetch("/api/store-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ store, message, history }),
      });
      const body = (await response.json()) as { reply?: string; productIds?: string[]; error?: string };
      answer = body.reply
        ? { role: "assistant", text: body.reply, productIds: body.productIds }
        : { role: "assistant", text: body.error ?? "Sorry, I could not answer that. Please try again.", failed: true };
    } catch {
      answer = { role: "assistant", text: "I could not connect. Please check your internet and try again.", failed: true };
    }
    setMessages((now) => [...now, answer]);
    setWaiting(false);
  };

  const count = cartItems.reduce((total, item) => total + item.quantity, 0);
  const bubble = "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed";

  if (!open) {
    return (
      <button
        ref={launcher}
        type="button"
        data-texture-disabled
        onClick={() => setOpen(true)}
        aria-label={`Chat with ${assistant.name}`}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-full shadow-xl transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none"
        // The ring keeps the button visible on a page section of its own colour.
        style={{ background: c.button, color: c.onButton, outlineColor: c.text, border: `3px solid ${c.onButton}` }}
      >
        <AssistantIcon icon={assistant.icon} />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label={assistant.name}
      onKeyDown={(e) => e.key === "Escape" && close()}
      className="fixed inset-x-3 bottom-3 z-40 flex h-[min(38rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96"
      style={{ background: c.bg, color: c.text, borderColor: c.border, fontFamily: bodyFont }}
    >
      <header className="flex items-center gap-3 px-4 py-3" style={{ background: c.button, color: c.onButton }}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ background: c.onButton, color: c.button }}>
          <AssistantIcon icon={assistant.icon} />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-base leading-tight" style={{ fontFamily: headingFont }}>{assistant.name}</b>
          <small className="block truncate text-xs opacity-80">AI assistant for {config.metadata.name}</small>
        </span>
        <button type="button" data-texture-disabled onClick={close} aria-label="Close chat" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-black/10">
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4" aria-live="polite">
        <p className={bubble} style={{ background: c.surface }}>Hi! Tell me what you are in the mood for and I will find it on our menu.</p>
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((starter) => (
              <button key={starter} type="button" data-texture-disabled onClick={() => ask(starter)} className="cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: c.border, background: c.card }}>
                {starter}
              </button>
            ))}
          </div>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`space-y-2 ${message.role === "user" ? "flex justify-end" : ""}`}>
            <p className={`${bubble} ${message.role === "user" ? "" : "w-fit"}`} style={message.role === "user" ? { background: c.button, color: c.onButton } : { background: c.surface }}>
              {message.text}
            </p>
            {message.productIds?.map((id) => {
              const product = config.products.find((p) => String(p.id) === id);
              return product && <DishCard key={id} product={product} />;
            })}
          </div>
        ))}

        {waiting && (
          <p className={`${bubble} w-fit`} style={{ background: c.surface }}>
            <span className="sr-only">{assistant.name} is typing</span>
            <span aria-hidden="true" className="flex gap-1 py-1.5">
              {[0, 150, 300].map((delay) => (
                <span key={delay} className="h-1.5 w-1.5 animate-pulse rounded-full motion-reduce:animate-none" style={{ background: c.text, animationDelay: `${delay}ms` }} />
              ))}
            </span>
          </p>
        )}
        <div ref={end} />
      </div>

      {count > 0 && (
        <div className="flex items-center gap-2 border-t px-4 py-2.5" style={{ borderColor: c.border, background: c.card }}>
          <button type="button" data-texture-disabled onClick={() => setCartOpen(true)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm font-semibold">
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="truncate underline underline-offset-2">{count} {count === 1 ? "item" : "items"} · {formatPrice(cartSubtotal)}</span>
          </button>
          <button type="button" data-texture-disabled onClick={() => router.push(href("/checkout"))} className="shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-bold" style={{ background: c.button, color: c.onButton }}>
            Checkout
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-center gap-2 border-t p-3"
        style={{ borderColor: c.border }}
      >
        {/* 16px text stops phones from zooming in on the field. */}
        <input
          ref={field}
          value={input}
          maxLength={500}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Your question"
          placeholder="Ask about our menu…"
          className="min-w-0 flex-1 rounded-full border px-4 py-2 text-base focus:outline-2 focus:outline-offset-1"
          style={{ background: c.card, color: c.text, borderColor: c.border, outlineColor: c.primary }}
        />
        <button type="submit" data-texture-disabled disabled={waiting || !input.trim()} aria-label="Send" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-40" style={{ background: c.button, color: c.onButton }}>
          <ArrowUp className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}

/** A suggested dish. Its price and availability come from the store's menu, never from the AI's words. */
function DishCard({ product }: { product: Product }) {
  const { addToCart, formatPrice } = useStore();
  const router = useRouter();
  const href = useStoreHref();
  const [added, setAdded] = useState(false);
  const soldOut = product.isAvailable === false;

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(timer);
  }, [added]);

  const add = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      description: product.description,
      image: product.image,
      price: product.price,
      quantity: 1,
      selectedAddOns: [],
      totalPrice: product.price,
    });
    setAdded(true);
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border p-2" style={{ background: c.card, borderColor: c.border }}>
      <button type="button" data-texture-disabled onClick={() => router.push(href(`/product/${product.id}`))} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg" style={{ background: c.surface }}>
          <Photo src={product.image} alt="" sizes="56px" />
        </span>
        <span className="min-w-0">
          <b className="line-clamp-2 text-sm leading-tight">{product.name}</b>
          <span className="mt-0.5 block text-sm font-semibold" style={{ color: c.primary }}>{formatPrice(product.price)}</span>
        </span>
      </button>
      <button
        type="button"
        data-texture-disabled
        onClick={add}
        disabled={soldOut}
        aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`}
        className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
        style={{ background: c.button, color: c.onButton }}
      >
        {soldOut ? "Sold out" : added ? <><Check className="h-3.5 w-3.5" /> Added</> : <><Plus className="h-3.5 w-3.5" /> Add</>}
      </button>
    </div>
  );
}

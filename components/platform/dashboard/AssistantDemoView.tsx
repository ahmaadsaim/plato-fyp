"use client";

import React, { useEffect, useRef } from "react";
import type { ThemeSummary } from "@/lib/theme/types";
import type { AssistantRequest } from "./HomeView";

type Intent = "bulk" | "design" | "item" | "other";

/** Placeholder routing by keywords, until a real assistant is connected. */
function detectIntent({ prompt, menuCard }: AssistantRequest): Intent {
  const text = prompt.toLowerCase();
  if (menuCard || /menu card|bulk|many|photo|scan|import/.test(text)) return "bulk";
  if (/design|theme|colou?r|look|style|font/.test(text)) return "design";
  if (/add|new|item|dish|product|price/.test(text)) return "item";
  return "other";
}

const REPLIES: Record<Intent, { title: string; text: string }> = {
  item: {
    title: "Adding a menu item",
    text: "The assistant will fill in the name, price, category and description from what you type, for you to check before saving.",
  },
  bulk: {
    title: "Adding items from a menu card",
    text: "The assistant will read your printed menu and list every item with its price, for you to check before saving.",
  },
  design: {
    title: "Designing your store",
    text: "The assistant will suggest a theme and colours that match your description.",
  },
  other: {
    title: "How can I help?",
    text: "Try asking to add a menu item, import a menu card, or design your store.",
  },
};

export function AssistantDemoView({
  request,
  themes,
  onBack,
  onAddProduct,
  onChooseTheme,
}: {
  request: AssistantRequest;
  themes: ThemeSummary[];
  onBack: () => void;
  onAddProduct: () => void;
  onChooseTheme: () => void;
}) {
  const intent = detectIntent(request);
  const reply = REPLIES[intent];
  const previewRef = useRef<HTMLImageElement>(null);

  // The attached card is only shown on this screen; nothing is uploaded.
  useEffect(() => {
    const image = previewRef.current;
    if (!image || !request.menuCard) return;
    const url = URL.createObjectURL(request.menuCard);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [request.menuCard]);

  const action =
    intent === "design"
      ? { label: "Open Theme & Design", run: onChooseTheme }
      : intent === "other"
        ? null
        : { label: "Add a product yourself", run: onAddProduct };

  return (
    <div className="max-w-2xl mx-auto py-8 space-y-5">
      <button type="button" onClick={onBack} className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer">
        ← Back to Home
      </button>

      <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-zinc-900 text-white text-sm px-4 py-2.5">
        {request.prompt || `Attached ${request.menuCard?.name}`}
      </p>

      <section className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-4">
        <span className="inline-block px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
          Demo: the assistant is not connected yet, so nothing is changed
        </span>
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">{reply.title}</h2>
          <p className="mt-1 text-sm text-zinc-600">{reply.text}</p>
        </div>

        {request.menuCard &&
          (request.menuCard.type.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img ref={previewRef} alt="Your menu card" className="max-h-64 rounded-2xl border border-zinc-200" />
          ) : (
            <p className="text-xs text-zinc-500">Attached: {request.menuCard.name}</p>
          ))}

        {intent === "bulk" && (
          <div className="rounded-2xl border border-zinc-200 divide-y divide-zinc-100 text-sm">
            <p className="px-4 py-2 text-xs text-zinc-500">Example of the list you would check</p>
            {[
              ["Zinger Burger", "Burgers", "550"],
              ["Masala Fries", "Sides", "250"],
              ["Mint Lemonade", "Drinks", "180"],
            ].map(([name, category, price]) => (
              <div key={name} className="flex items-center gap-3 px-4 py-2.5">
                <span className="font-semibold text-zinc-900">{name}</span>
                <span className="text-xs text-zinc-500">{category}</span>
                <span className="ml-auto font-mono text-zinc-700">{price}</span>
              </div>
            ))}
          </div>
        )}

        {intent === "design" && (
          <ul className="grid grid-cols-3 gap-3">
            {themes.slice(0, 3).map((theme) => (
              <li key={theme.id} className="rounded-2xl border border-zinc-200 p-3 text-xs font-semibold text-zinc-800">
                {theme.name}
              </li>
            ))}
          </ul>
        )}

        {action && (
          <button
            type="button"
            onClick={action.run}
            className="px-4 py-2 rounded-full bg-lime-500 hover:bg-lime-400 text-black text-xs font-bold cursor-pointer"
          >
            {action.label}
          </button>
        )}
      </section>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Loader2, Maximize2, Minimize2, SquarePen, X } from "lucide-react";
import { publishThemeAction } from "@/app/actions/themes";
import type { CheckReport } from "@/lib/theme/generate";
import type { ThemeSummary } from "@/lib/theme/types";
import type { AssistantRequest } from "./HomeView";
import { ThemeThumbnail } from "./ThemeThumbnail";
import { Composer } from "./Composer";
import { AssistantCardView, RichText } from "./AssistantCards";
import type { AssistantCard } from "@/lib/ai/tools/types";
import { shrinkImage } from "./shrinkImage";
import type { Panel } from "@/lib/access/panels";

type Intent = "bulk" | "design" | "item" | "other";

/** Placeholder routing by keywords, used only when the AI is not set up. */
function detectIntent({ prompt, menuCard }: AssistantRequest): Intent {
  const text = prompt.toLowerCase();
  if (menuCard || /menu card|bulk|many|photo|scan|import/.test(text)) return "bulk";
  if (/theme|design|colou?r|look|style|font|reference/.test(text)) return "design";
  if (/add|new|item|dish|product|price/.test(text)) return "item";
  return "other";
}

const REPLIES: Record<Intent, { text: string; action?: "product" | "theme" }> = {
  item: { text: "I can fill in the name, price, category and description from what you type, for you to check before saving.", action: "product" },
  bulk: { text: "I can read your printed menu and list every item with its price, for you to check before saving.", action: "product" },
  design: { text: "Describe the look you want, like “make a theme like a classic burger chain”, or pick one from your themes.", action: "theme" },
  other: { text: "Try asking me to add a menu item, import a menu card, or design your store." },
};

const LABELS = { product: "Add a product yourself", theme: "Open Theme & Design" } as const;

/** A theme the assistant made, waiting to be saved. */
export interface MadeTheme {
  names: string[];
  description: string;
  report: CheckReport;
  summary: ThemeSummary;
  /** Set once saved. */
  savedAs?: "public" | "private";
  saveError?: string;
}

interface Exchange {
  id: string;
  prompt: string;
  attachment?: string;
  /** A small copy of the attached picture, shown with the question. */
  preview?: string;
  text: string;
  action?: "product" | "theme";
  /** Stages shown while the answer is being made; the last one is the current one. */
  steps?: string[];
  theme?: MadeTheme;
  /** Details the assistant looked up (orders, sales), shown under its answer. */
  cards?: AssistantCard[];
  pending?: boolean;
  error?: boolean;
  /** Answered by the built-in keywords, not the AI. */
  demo?: boolean;
}

const KEEP = 3;
const STORAGE = "plato_assistant_history";

/** The last few exchanges, kept in this browser so they are still here after a refresh. */
function load(): Exchange[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "[]");
    return Array.isArray(saved) ? saved.slice(-KEEP) : [];
  } catch {
    return [];
  }
}

/** The assistant, as a panel beside the page. Answers appear as they are written. */
export function AssistantPanel({
  storeName,
  storeSlug,
  canOpen,
  request,
  onRequestHandled,
  onClose,
  onAddProduct,
  onChooseTheme,
  onReviewTheme,
  onThemeSaved,
  onTryTheme,
  onOpenSales,
  onOpenProducts,
}: {
  storeName: string;
  /** The store the assistant looks things up for (orders, sales, menu). */
  storeSlug: string;
  canOpen: (panel: Panel) => boolean;
  /** A question to answer as soon as the panel is open. Each one has its own `nonce`. */
  request: (AssistantRequest & { nonce: number }) | null;
  /** Called once the question has been taken, so it is never answered a second time. */
  onRequestHandled: () => void;
  onClose: () => void;
  onAddProduct: () => void;
  onChooseTheme: () => void;
  /** Opens a made theme in the full preview, to rename and save it. */
  onReviewTheme: (made: MadeTheme) => void;
  onThemeSaved: (theme: ThemeSummary) => void;
  onTryTheme: (themeId: string) => void;
  /** Opens the Sales or the Orders panel. */
  onOpenSales: (panel: "sales" | "orders") => void;
  onOpenProducts: () => void;
}) {
  const [history, setHistory] = useState<Exchange[]>(load);
  const [wide, setWide] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const handled = useRef<number | null>(null);
  const busy = history.some((e) => e.pending);

  const save = (list: Exchange[]) => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(list.filter((e) => !e.pending)));
    } catch {}
  };

  const patch = (id: string, change: (e: Exchange) => Exchange, persist = false) =>
    setHistory((current) => {
      const next = current.map((e) => (e.id === id ? change(e) : e));
      if (persist) save(next);
      return next;
    });

  const answer = async (asked: AssistantRequest) => {
    const id = `${Date.now()}`;
    const prompt = asked.prompt || (asked.reference ? "Make a theme that looks like my picture" : "Here is my menu card");
    const past = history.filter((e) => !e.pending && !e.error).map((e) => ({ prompt: e.prompt, text: e.text }));
    const attached = asked.menuCard ?? asked.reference;
    const preview = attached && attached.type.startsWith("image/") ? await shrinkImage(attached, 240).catch(() => undefined) : undefined;
    setHistory((current) => [...current, { id, prompt, attachment: attached?.name, preview, text: "", pending: true }].slice(-KEEP));

    const fallback = () => {
      const reply = REPLIES[detectIntent(asked)];
      patch(id, (e) => ({ ...e, pending: false, demo: true, text: reply.text, action: reply.action }), true);
    };

    try {
      const message = prompt;
      let image: string | undefined;
      let menuImage: string | undefined;
      if (asked.menuCard) {
        if (asked.menuCard.type === "application/pdf") {
          return patch(id, (e) => ({ ...e, pending: false, error: true, text: "I can read a photo of the menu card (PNG, JPG or WebP) but not a PDF yet. Take a photo or a screenshot and attach that." }), true);
        }
        try {
          menuImage = await shrinkImage(asked.menuCard, 1800);
        } catch {
          return patch(id, (e) => ({ ...e, pending: false, error: true, text: "That file could not be read as a picture. Try a PNG or JPG." }), true);
        }
      }
      if (asked.reference) {
        try {
          image = await shrinkImage(asked.reference);
        } catch {
          return patch(id, (e) => ({ ...e, pending: false, error: true, text: "That file could not be read as a picture. Try a PNG or JPG." }), true);
        }
      }
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeName, storeSlug, history: past, message, image, menuImage }),
      });
      // 503: no AI is set up on the server.
      if (response.status === 503 || !response.body) return fallback();

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as { t: string; text?: string; card?: AssistantCard; action?: "product" | "theme"; theme?: { names: string[]; description: string; report: CheckReport; summary: ThemeSummary } };
          if (event.t === "step") patch(id, (e) => ({ ...e, steps: [...(e.steps ?? []), event.text ?? ""] }));
          if (event.t === "card" && event.card) patch(id, (e) => ({ ...e, cards: [...(e.cards ?? []), event.card!] }));
          if (event.t === "token") patch(id, (e) => ({ ...e, text: e.text + (event.text ?? "") }));
          if (event.t === "error") {
            finished = true;
            patch(id, (e) => ({ ...e, pending: false, error: true, text: event.text ?? "Something went wrong." }), true);
          }
          if (event.t === "done") {
            finished = true;
            patch(
              id,
              (e) => ({ ...e, pending: false, action: event.action, theme: event.theme && { ...event.theme }, text: e.text.trim() }),
              true
            );
          }
        }
      }
      if (!finished) patch(id, (e) => ({ ...e, pending: false, error: true, text: e.text || "The answer was cut off. Please try again." }), true);
    } catch {
      fallback();
    }
  };

  useEffect(() => {
    if (!request || handled.current === request.nonce) return;
    handled.current = request.nonce;
    onRequestHandled();
    void answer(request);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [history]);

  const saveTheme = async (exchange: Exchange, visibility: "public" | "private") => {
    const made = exchange.theme;
    if (!made) return;
    const result = await publishThemeAction(made.summary.id, { name: made.names[0], description: made.description, visibility });
    if (!result.success) return patch(exchange.id, (e) => ({ ...e, theme: e.theme && { ...e.theme, saveError: result.error } }), true);
    onThemeSaved(result.theme);
    patch(exchange.id, (e) => ({ ...e, theme: e.theme && { ...e.theme, summary: result.theme, savedAs: visibility, saveError: undefined } }), true);
  };

  const clear = () => {
    setHistory([]);
    save([]);
  };

  const iconButton = "rounded-full border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 cursor-pointer";
  const pill = "rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer";

  return (
    <aside
      aria-label="Assistant"
      className={`fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col border-l border-zinc-200 bg-white lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:shrink-0 ${
        wide ? "lg:w-[34rem]" : "lg:w-96"
      }`}
    >
      <div className="flex items-center gap-2 px-4 py-3">
        <h2 className="mr-auto truncate text-sm font-semibold text-zinc-900">Assistant</h2>
        <button type="button" onClick={clear} title="New chat" aria-label="New chat" className={iconButton}>
          <SquarePen className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={() => setWide((w) => !w)} title={wide ? "Narrow" : "Wider"} aria-label="Resize" className={`${iconButton} hidden lg:block`}>
          {wide ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
        <button type="button" onClick={onClose} title="Close" aria-label="Close assistant" className={iconButton}>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        {history.length === 0 && (
          <p className="rounded-2xl bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
            Hi! What can I help you with in your store today? Try “make a theme like a classic burger chain”.
          </p>
        )}
        {history.map((exchange) => {
          const steps = exchange.steps ?? [];
          return (
            <div key={exchange.id} className="space-y-3">
              <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-zinc-100 px-4 py-2 text-sm text-zinc-900">
                {exchange.preview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={exchange.preview} alt={exchange.attachment ?? "Attached picture"} className="mb-2 max-h-40 w-auto rounded-2xl border border-zinc-200 object-cover" />
                )}
                {exchange.prompt}
                {exchange.attachment && <span className="mt-1 block text-[11px] text-zinc-500">Attached: {exchange.attachment}</span>}
              </p>
              <div className={`max-w-[94%] space-y-3 rounded-3xl rounded-bl-md px-4 py-3 text-sm ${exchange.error ? "bg-red-50 text-red-800" : "bg-zinc-50 text-zinc-700"}`}>
                {exchange.demo && (
                  <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Demo replies: the AI is not set up
                  </span>
                )}

                {steps.length > 0 && (
                  <ul className="space-y-1">
                    {steps.map((step, index) => {
                      const current = exchange.pending && index === steps.length - 1;
                      return (
                        <li key={step} className="flex items-center gap-2 text-xs text-zinc-500">
                          {current ? <Loader2 className="h-3 w-3 animate-spin text-lime-600" /> : <Check className="h-3 w-3 text-lime-600" />}
                          {step}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {exchange.text ? (
                  <div>
                    <RichText text={exchange.text} />
                    {exchange.pending && <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-zinc-400" />}
                  </div>
                ) : (
                  exchange.pending && steps.length === 0 && <p className="text-zinc-400">Thinking...</p>
                )}

                {exchange.cards?.map((card, index) => <AssistantCardView key={index} card={card} onOpenSales={onOpenSales} storeSlug={storeSlug} onOpenProducts={onOpenProducts} />)}

                {exchange.theme && (
                  <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                    <ThemeThumbnail theme={exchange.theme.summary} />
                    <div className="space-y-2 p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-bold text-zinc-900">{exchange.theme.names[0]}</span>
                        <span className="shrink-0 text-[10px] text-zinc-500">
                          {exchange.theme.report.passed} of {exchange.theme.report.total} checks passed
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500">{exchange.theme.description}</p>
                      <p className="text-[11px] text-zinc-400">Home, dish and checkout pages are included.</p>
                      {exchange.theme.saveError && <p role="alert" className="text-xs text-red-600">{exchange.theme.saveError}</p>}
                      {exchange.theme.savedAs ? (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-lime-700">
                            Saved {exchange.theme.savedAs === "public" ? "and shared in Explore themes" : "for you only"}.
                          </p>
                          <button type="button" onClick={() => onTryTheme(exchange.theme!.summary.id)} className={`${pill} bg-lime-500 text-black hover:bg-lime-400`}>
                            Try it on my store
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => onReviewTheme(exchange.theme!)} className={`${pill} bg-zinc-900 text-white hover:bg-zinc-700`}>
                            Preview
                          </button>
                          <button type="button" onClick={() => saveTheme(exchange, "private")} className={`${pill} border border-zinc-300 text-zinc-800 hover:bg-zinc-50`}>
                            Save privately
                          </button>
                          <button type="button" onClick={() => saveTheme(exchange, "public")} className={`${pill} border border-zinc-300 text-zinc-800 hover:bg-zinc-50`}>
                            Save &amp; share
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!exchange.pending && !exchange.theme && exchange.action && canOpen(exchange.action === "theme" ? "restaurant-theme" : "restaurant-menu") && (
                  <button
                    type="button"
                    onClick={() => (exchange.action === "product" ? onAddProduct() : onChooseTheme())}
                    className={`${pill} bg-lime-500 text-black hover:bg-lime-400`}
                  >
                    {LABELS[exchange.action]}
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <div className="p-3">
        <Composer
          busy={busy}
          menuOpensUp
          canOpen={canOpen}
          onAddProduct={onAddProduct}
          onSubmit={({ prompt, file, kind }) =>
            void answer({ prompt, menuCard: kind === "menu" ? file : undefined, reference: kind === "reference" ? file : undefined })
          }
        />
      </div>
    </aside>
  );
}

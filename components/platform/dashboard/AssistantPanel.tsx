"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, SquarePen, X } from "lucide-react";
import { askAssistantAction } from "@/app/actions/assistant";
import type { AssistantRequest } from "./HomeView";

type Intent = "bulk" | "design" | "item" | "other";

/** Placeholder routing by keywords, until a real assistant is connected. */
function detectIntent({ prompt, menuCard }: AssistantRequest): Intent {
  const text = prompt.toLowerCase();
  if (menuCard || /menu card|bulk|many|photo|scan|import/.test(text)) return "bulk";
  if (/theme|design|colou?r|look|style|font|reference/.test(text)) return "design";
  if (/add|new|item|dish|product|price/.test(text)) return "item";
  return "other";
}

const REPLIES: Record<Intent, { text: string; action?: "product" | "theme" | "studio"; label?: string }> = {
  item: {
    text: "I can fill in the name, price, category and description from what you type, for you to check before saving.",
    action: "product",
    label: "Add a product yourself",
  },
  bulk: {
    text: "I can read your printed menu and list every item with its price, for you to check before saving.",
    action: "product",
    label: "Add a product yourself",
  },
  design: {
    text: "Attach a picture of a design you like and I will build a theme from it, or pick one from your themes.",
    action: "theme",
    label: "Open Theme & Design",
  },
  other: { text: "Try asking me to add a menu item, import a menu card, or design your store." },
};

interface Exchange {
  id: string;
  prompt: string;
  attachment?: string;
  text: string;
  action?: "product" | "theme" | "studio";
  label?: string;
  /** Waiting for the AI. */
  pending?: boolean;
  /** Answered by the built-in keywords, not the AI. */
  demo?: boolean;
}

const LABELS = { product: "Add a product yourself", theme: "Open Theme & Design", studio: "Make a theme from a picture" } as const;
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

/** The assistant, as a panel beside the page. Nothing is changed yet: replies are a demo. */
export function AssistantPanel({
  storeName,
  request,
  onClose,
  onAddProduct,
  onChooseTheme,
  onCreateTheme,
}: {
  storeName: string;
  /** A question to answer as soon as the panel is open. Each one has its own `nonce`. */
  request: (AssistantRequest & { nonce: number }) | null;
  onClose: () => void;
  onAddProduct: () => void;
  onChooseTheme: () => void;
  onCreateTheme: () => void;
}) {
  const [history, setHistory] = useState<Exchange[]>(load);
  const [wide, setWide] = useState(false);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const handled = useRef<number | null>(null);

  const save = (list: Exchange[]) => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(list.filter((e) => !e.pending)));
    } catch {}
  };

  const answer = async (asked: AssistantRequest) => {
    const id = `${Date.now()}`;
    const prompt = asked.prompt || "Here is my menu card";
    const base: Exchange = { id, prompt, attachment: asked.menuCard?.name, text: "", pending: true };
    const past = history.filter((e) => !e.pending).map((e) => ({ prompt: e.prompt, text: e.text }));
    setHistory((current) => [...current, base].slice(-KEEP));

    let done: Exchange;
    try {
      const reply = await askAssistantAction(storeName, past, asked.menuCard ? `${prompt} (a photo of my menu card is attached; you cannot read it yet)` : prompt);
      if (reply) done = { ...base, pending: false, text: reply.text, action: reply.action, label: reply.action && LABELS[reply.action] };
      else throw new Error("not set up");
    } catch {
      const fallback = REPLIES[detectIntent(asked)];
      done = { ...base, pending: false, demo: true, text: fallback.text, action: fallback.action, label: fallback.label };
    }
    setHistory((current) => {
      const next = current.map((e) => (e.id === id ? done : e));
      save(next);
      return next;
    });
  };

  useEffect(() => {
    if (!request || handled.current === request.nonce) return;
    handled.current = request.nonce;
    void answer(request);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [history]);

  const run = (action: Exchange["action"]) => {
    if (action === "product") onAddProduct();
    if (action === "theme") onChooseTheme();
    if (action === "studio") onCreateTheme();
  };

  const clear = () => {
    setHistory([]);
    save([]);
  };

  const iconButton = "rounded-full border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 cursor-pointer";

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
          <p className="rounded-2xl bg-zinc-50 px-4 py-3 text-sm text-zinc-600">Hi! What can I help you with in your store today?</p>
        )}
        {history.map((exchange) => (
          <div key={exchange.id} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-zinc-100 px-4 py-2 text-sm text-zinc-900">
              {exchange.prompt}
              {exchange.attachment && <span className="mt-1 block text-[11px] text-zinc-500">Attached: {exchange.attachment}</span>}
            </p>
            <div className="max-w-[92%] space-y-3 rounded-3xl rounded-bl-md bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
              {exchange.demo && (
                <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  Demo replies: the AI is not set up
                </span>
              )}
              <p>{exchange.pending ? <span className="text-zinc-400">Thinking...</span> : exchange.text}</p>
              {!exchange.pending && exchange.action && exchange.label && (
                <button type="button" onClick={() => run(exchange.action)} className="rounded-full bg-lime-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-lime-400 cursor-pointer">
                  {exchange.label}
                </button>
              )}
              {!exchange.pending && exchange.action === "theme" && (
                <button type="button" onClick={() => run("studio")} className="ml-2 rounded-full border border-zinc-300 px-3.5 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-white cursor-pointer">
                  Make one from a picture
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          void answer({ prompt: text.trim() });
          setText("");
        }}
        className="m-3 flex items-end gap-2 rounded-2xl border border-zinc-200 p-2 focus-within:border-lime-500"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={2}
          aria-label="Message the assistant"
          placeholder="Ask the assistant"
          className="w-full resize-none bg-transparent px-2 py-1 text-sm focus:outline-none"
        />
        <button type="submit" disabled={!text.trim() || history.some((e) => e.pending)} className="rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed">
          Send
        </button>
      </form>
    </aside>
  );
}

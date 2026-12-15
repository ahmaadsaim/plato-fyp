"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, ClipboardList, FileText, ImagePlus, Palette, PackagePlus, Plus, TrendingUp, Type, X, type LucideIcon } from "lucide-react";
import { useFileDrop } from "./useFileDrop";
import type { Panel } from "@/lib/access/panels";

export type AttachmentKind = "reference" | "menu";

export interface ComposerSubmit {
  prompt: string;
  file?: File;
  kind?: AttachmentKind;
}

type MenuAction = "add-item" | "menu-card" | "theme-picture" | "theme-words" | "open-orders" | "sales" | "write";

interface MenuItem {
  action: MenuAction;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** The panel this is part of. Without access to it, the entry is not shown. */
  panel?: Panel;
}

const GROUPS: { title: string; items: MenuItem[] }[] = [
  {
    title: "Add",
    items: [
      { action: "add-item", label: "Add a menu item", hint: "Name, price and photo", icon: PackagePlus, panel: "restaurant-menu" },
      { action: "menu-card", label: "Import a menu card", hint: "Photo or PDF of your printed menu", icon: FileText, panel: "restaurant-menu" },
    ],
  },
  {
    title: "Design",
    items: [
      { action: "theme-picture", label: "Theme from a picture", hint: "Attach a site or brand you like", icon: ImagePlus, panel: "restaurant-theme" },
      { action: "theme-words", label: "Theme from words", hint: "“Make a theme like a burger chain”", icon: Palette, panel: "restaurant-theme" },
    ],
  },
  {
    title: "Ask",
    items: [
      { action: "open-orders", label: "Orders not completed", hint: "What still needs your attention", icon: ClipboardList, panel: "orders" },
      { action: "sales", label: "How are my sales?", hint: "Today and the last 7 days", icon: TrendingUp, panel: "sales" },
      { action: "write", label: "Write something", hint: "Ask anything about your store", icon: Type },
    ],
  },
];

const isAccepted = (file: File) => file.type.startsWith("image/") || file.type === "application/pdf";

/**
 * The box where the owner talks to the assistant. The + button holds everything they can add or ask,
 * a picture can be dropped on the box or pasted into it, and Enter sends.
 */
export function Composer({
  busy = false,
  menuOpensUp = false,
  placeholder = "Ask the assistant",
  canOpen,
  onSubmit,
  onAddProduct,
}: {
  busy?: boolean;
  /** The menu opens above the box (when the box sits at the bottom of the screen). */
  menuOpensUp?: boolean;
  placeholder?: string;
  canOpen: (panel: Panel) => boolean;
  onSubmit: (input: ComposerSubmit) => void;
  onAddProduct: () => void;
}) {
  const groups = GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.panel || canOpen(item.panel)) })).filter((group) => group.items.length > 0);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [kind, setKind] = useState<AttachmentKind>("reference");
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const wanted = useRef<AttachmentKind>("reference");

  const previewUrl = useMemo(() => (file?.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  // Close the menu on a click elsewhere or Escape.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const attach = (picked: File, as?: AttachmentKind) => {
    setFile(picked);
    // A PDF can only be a menu card; a picture is a design reference unless the owner says it is a menu.
    setKind(as ?? (picked.type === "application/pdf" || /\bmenu\b/i.test(text) ? "menu" : "reference"));
    area.current?.focus();
  };

  const { isDragging, handlers } = useFileDrop((dropped) => attach(dropped), isAccepted, busy);
  const canSend = !busy && (text.trim() !== "" || !!file);

  const send = (prompt = text) => {
    if (busy || (prompt.trim() === "" && !file)) return;
    onSubmit({ prompt: prompt.trim(), file, kind: file ? kind : undefined });
    setText("");
    setFile(undefined);
    setOpen(false);
  };

  const choose = (as: AttachmentKind) => {
    wanted.current = as;
    setOpen(false);
    if (picker.current) {
      picker.current.accept = as === "reference" ? "image/png,image/jpeg,image/webp" : "image/*,application/pdf";
      picker.current.click();
    }
  };
  const prefill = (value: string) => {
    setText(value);
    setOpen(false);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(value.length, value.length);
    });
  };

  const run = (action: MenuAction) => {
    if (action === "add-item") {
      setOpen(false);
      onAddProduct();
    }
    if (action === "menu-card") choose("menu");
    if (action === "theme-picture") choose("reference");
    if (action === "theme-words") prefill("Make a theme like ");
    if (action === "open-orders") send("Which orders are not completed?");
    if (action === "sales") send("How are my sales today and this week?");
    if (action === "write") prefill("");
  };

  return (
    <div ref={box} className="relative">
      <form
        {...handlers}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className={`rounded-3xl border bg-white p-3 shadow-sm transition-colors ${isDragging ? "border-lime-500 bg-lime-50 ring-4 ring-lime-100" : "border-zinc-200 focus-within:border-lime-500"}`}
      >
        {isDragging && <p className="mb-2 rounded-2xl border border-dashed border-lime-500 py-3 text-center text-xs font-semibold text-lime-800">Drop the picture here</p>}

        {file && (
          <div className="mb-2 flex items-center gap-3 rounded-2xl bg-zinc-50 p-2">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-500"><FileText className="h-5 w-5" /></span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-900">{file.name}</p>
              <div className="mt-1 flex gap-1" role="group" aria-label="Use this file as">
                {([["reference", "Design reference"], ["menu", "Menu card"]] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={file.type === "application/pdf" && value === "reference"}
                    aria-pressed={kind === value}
                    onClick={() => setKind(value)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-30 ${kind === value ? "bg-zinc-900 text-white" : "border border-zinc-200 text-zinc-600 hover:bg-white"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setFile(undefined)} aria-label="Remove the file" className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-200 cursor-pointer"><X className="h-4 w-4" /></button>
          </div>
        )}

        <textarea
          ref={area}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send();
            }
          }}
          onPaste={(event) => {
            const pasted = [...event.clipboardData.files].find(isAccepted);
            if (pasted) {
              event.preventDefault();
              attach(pasted);
            }
          }}
          rows={2}
          aria-label="Message the assistant"
          placeholder={file ? (kind === "reference" ? "Anything to add? e.g. a cosy Italian bakery" : "Anything to add about the menu?") : placeholder}
          className="w-full resize-none bg-transparent px-2 py-1 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none"
        />

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Add or ask"
            title="Add or ask"
            className={`flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer transition-colors ${open ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"}`}
          >
            <Plus className={`h-4 w-4 transition-transform ${open ? "rotate-45" : ""}`} />
          </button>
          <button type="submit" disabled={!canSend} aria-label="Send" title="Send" className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-30">
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
      </form>

      {open && (
        <div role="menu" aria-label="Add or ask" className={`absolute left-0 z-20 w-72 max-w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white py-1 shadow-xl ${menuOpensUp ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {groups.map((group) => (
            <div key={group.title} className="py-1">
              <p className="px-4 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{group.title}</p>
              {group.items.map((item) => (
                <button key={item.label} type="button" role="menuitem" onClick={() => run(item.action)} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-zinc-50 cursor-pointer">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700"><item.icon className="h-4 w-4" /></span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-zinc-900">{item.label}</span>
                    <span className="block truncate text-[11px] text-zinc-500">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <input
        ref={picker}
        type="file"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) attach(picked, wanted.current);
          event.target.value = "";
        }}
      />
    </div>
  );
}

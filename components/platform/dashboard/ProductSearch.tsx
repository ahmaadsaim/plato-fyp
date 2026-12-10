"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Search, Utensils, PencilLine, LoaderCircle } from "lucide-react";
import { getStoreMenuAction } from "@/app/actions/tenant";
import { imageUrl } from "@/lib/media/url";
import { finalPrice, searchProducts } from "@/lib/store/search";
import type { MenuItem } from "@/lib/store/types";
import type { Tenant } from "@/lib/tenant";

interface LoadedMenu {
  slug: string;
  items: MenuItem[];
  currencySymbol: string;
  failed: boolean;
}

/** Header search over the open store's dishes. Choosing a result opens its editor. */
export function ProductSearch({
  tenant,
  onSelectProduct,
}: {
  tenant: Tenant | null;
  onSelectProduct: (itemId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menu, setMenu] = useState<LoadedMenu | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // Reloaded on every focus, so results include whatever was saved since the last search.
  const loadMenu = () => {
    if (!tenant) return;
    const slug = tenant.slug;
    const fail = () => setMenu({ slug, items: [], currencySymbol: "", failed: true });
    getStoreMenuAction(slug).then((result) => {
      if (!result) return fail();
      setMenu({ slug, items: result.items, currencySymbol: result.currencySymbol, failed: false });
    }, fail);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // A menu that belongs to another store is never shown.
  const current = menu && menu.slug === tenant?.slug ? menu : null;
  const results = current ? searchProducts(current.items, query) : [];
  const showPanel = isOpen && !!tenant && query.trim() !== "";
  const active = Math.min(activeIndex, results.length - 1);

  const choose = (item: MenuItem) => {
    setQuery("");
    setIsOpen(false);
    inputRef.current?.blur();
    onSelectProduct(item.id);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    } else if (results.length === 0) {
      return;
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((active + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((active - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(results[active]);
    }
  };

  return (
    // Not positioned on phones, so the results can span the whole header there.
    <div className="w-full sm:relative">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search dishes"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel && results.length > 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          disabled={!tenant}
          value={query}
          placeholder={tenant ? `Search dishes in ${tenant.name}…` : "Add a store to search dishes"}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            loadMenu();
          }}
          onBlur={() => setIsOpen(false)}
          onKeyDown={handleKeyDown}
          className="w-full h-10 pl-10 pr-4 sm:pr-14 rounded-xl bg-white/[0.07] border border-white/10 text-sm text-white placeholder-zinc-400 transition-all hover:bg-white/10 focus:outline-none focus:bg-white/10 focus:border-lime-400/70 focus:ring-4 focus:ring-lime-400/15 disabled:cursor-not-allowed"
        />
        <kbd className="hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md border border-white/10 bg-white/5 text-[10px] font-mono text-zinc-400 pointer-events-none">
          ⌘K
        </kbd>
      </div>

      {showPanel && (
        <div
          // Keeps the input focused while a result is clicked.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-3 right-3 top-16 sm:left-0 sm:right-0 sm:top-full sm:mt-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl z-50"
        >
          {!current ? (
            <p className="flex items-center justify-center gap-2 py-5 text-xs text-zinc-500">
              <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
              Searching…
            </p>
          ) : current.failed ? (
            <p role="alert" className="py-5 text-center text-xs text-red-700">
              Could not load the menu. Try again.
            </p>
          ) : results.length === 0 ? (
            <p role="status" className="py-5 text-center text-xs text-zinc-500">
              No dishes match “{query.trim()}” in {tenant.name}.
            </p>
          ) : null}

          <ul id={listId} role="listbox" aria-label="Matching dishes" className="max-h-[60vh] overflow-y-auto">
            {results.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(item)}
                className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer ${index === active ? "bg-zinc-100" : ""}`}
              >
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl(item.image, 80)} alt="" className="w-10 h-10 rounded-lg object-cover bg-zinc-100 flex-shrink-0" />
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-400 flex-shrink-0">
                    <Utensils className="w-4 h-4" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-zinc-900">{item.name}</span>
                  <span className="block truncate text-[11px] text-zinc-500">
                    {item.category}
                    {item.isAvailable === false && <span className="text-red-600"> · Sold out</span>}
                  </span>
                </span>
                <span className="text-right text-xs font-mono font-bold text-lime-700 flex-shrink-0">
                  {current?.currencySymbol} {finalPrice(item).toFixed(2)}
                  {finalPrice(item) < item.price && (
                    <span className="block text-[10px] font-normal text-zinc-400 line-through">
                      {item.price.toFixed(2)}
                    </span>
                  )}
                </span>
                <PencilLine
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 flex-shrink-0 ${index === active ? "text-zinc-700" : "text-transparent"}`}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

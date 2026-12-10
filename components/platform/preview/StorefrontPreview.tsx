"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { StorefrontData } from "@/lib/theme/types";
import { Storefront } from "@/storefront/Storefront";
import { InlineEdit } from "@/storefront/EditableText";

/** Dashed box on pointing, solid box on the chosen text. */
const EDIT_STYLES = `
[data-edit] { cursor: text; border-radius: 3px; outline: 2px dashed transparent; outline-offset: 3px; }
[data-edit]:hover { outline-color: #3b82f6; background-color: rgba(59, 130, 246, 0.12); }
[data-edit]:focus { outline: 2px solid #3b82f6; }
`;

const toEditor = (message: object) => window.parent.postMessage(message, window.location.origin);

/** Renders the storefront for the theme editor in the parent window: shows its drafts, reports clicked text. */
export function StorefrontPreview({
  initialData,
  page = "home",
  productId,
}: {
  initialData: StorefrontData;
  page?: string;
  productId?: string;
}) {
  const [data, setData] = useState(initialData);
  const [selected, setSelected] = useState<string | null>(null);
  const [typing, setTyping] = useState<string | null>(null);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "plato:preview") setData(event.data.data ?? initialData);
      if (event.data?.type === "plato:selected") setSelected(event.data.field);
    };
    window.addEventListener("message", receive);
    toEditor({ type: "plato:preview-ready" });
    return () => window.removeEventListener("message", receive);
  }, [initialData]);

  // After a redraw, tell the editor what the chosen text now reads (e.g. after a reset).
  useEffect(() => {
    if (!selected || typing) return;
    const element = document.querySelector(`[data-edit="${CSS.escape(selected)}"]`);
    if (element) toEditor({ type: "plato:text", field: selected, text: element.textContent });
  }, [data, selected, typing]);

  const inline = useMemo(
    () => ({
      field: typing,
      onInput: (field: string, text: string) => toEditor({ type: "plato:input", field, text }),
      onDone: () => setTyping(null),
    }),
    [typing]
  );

  return (
    <div
      // Nothing is ordered from the preview.
      onSubmitCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClickCapture={(e) => {
        const target = e.target as HTMLElement;
        const text = target.closest<HTMLElement>("[data-edit]");
        if (text) {
          e.preventDefault();
          e.stopPropagation();
          const field = text.dataset.edit!;
          setSelected(field);
          setTyping(field);
          toEditor({ type: "plato:select", field, text: text.textContent });
          return;
        }
        // In-page links still scroll; links that would leave the preview do nothing.
        const link = target.closest("a");
        if (link && !link.getAttribute("href")?.startsWith("#")) e.preventDefault();
      }}
    >
      <style>{EDIT_STYLES}</style>
      {selected && (
        <style>{`[data-edit="${selected}"] { outline: 2px solid #3b82f6; }`}</style>
      )}
      <InlineEdit.Provider value={inline}>
        <Storefront key={data.theme.id} data={data} page={page} productId={productId} sampleCart={page === "checkout"} />
      </InlineEdit.Provider>
    </div>
  );
}

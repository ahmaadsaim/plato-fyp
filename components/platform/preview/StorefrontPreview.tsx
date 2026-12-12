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

/** The picture under the pointer that the owner may swap, unless text or a button is on top of it. */
function pictureAt(x: number, y: number): HTMLElement | null {
  const stack = document.elementsFromPoint(x, y) as HTMLElement[];
  const top = stack[0];
  if (!top || top.closest("[data-edit], a, button, input")) return null;
  return stack.find((element) => element.dataset?.editImage) ?? null;
}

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
  /** The swappable picture under the pointer, for the "Change picture" hint. */
  const [hover, setHover] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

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
      onMouseMove={(e) => {
        const picture = pictureAt(e.clientX, e.clientY);
        const box = picture?.getBoundingClientRect();
        setHover(box ? { top: box.top, left: box.left, width: box.width, height: box.height } : null);
      }}
      onMouseLeave={() => setHover(null)}
      onClickCapture={(e) => {
        const target = e.target as HTMLElement;
        const text = target.closest<HTMLElement>("[data-edit]");
        if (!text) {
          const picture = pictureAt(e.clientX, e.clientY);
          if (picture) {
            e.preventDefault();
            e.stopPropagation();
            toEditor({ type: "plato:image", field: picture.dataset.editImage });
            return;
          }
        }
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
      {hover && (
        <div
          aria-hidden="true"
          style={{ position: "fixed", zIndex: 60, pointerEvents: "none", top: hover.top, left: hover.left, width: hover.width, height: hover.height, outline: "3px solid #3b82f6", outlineOffset: "-3px", background: "rgba(59,130,246,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <span style={{ background: "#18181b", color: "#fff", font: "700 13px system-ui", padding: "8px 14px", borderRadius: 999 }}>Change picture</span>
        </div>
      )}
      {selected && (
        <style>{`[data-edit="${selected}"] { outline: 2px solid #3b82f6; }`}</style>
      )}
      <InlineEdit.Provider value={inline}>
        <Storefront key={data.theme.id} data={data} page={page} productId={productId} sampleCart={page === "checkout"} />
      </InlineEdit.Provider>
    </div>
  );
}

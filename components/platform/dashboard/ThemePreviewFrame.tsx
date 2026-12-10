"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { previewStorefrontAction } from "@/app/actions/tenant";
import type { ThemeDraft } from "@/lib/store-config";
import type { StorefrontData } from "@/lib/theme/types";

/**
 * The real storefront of one store, shown in a frame and drawn with a theme the owner has not
 * applied yet. Laid out at a desktop width, then scaled down to fit.
 */
export function ThemePreviewFrame({
  slug,
  draft,
  page,
  width = 1100,
}: {
  slug: string;
  draft: ThemeDraft;
  page: "home" | "product" | "checkout";
  width?: number;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const data = useRef<StorefrontData | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: "plato:preview", data: data.current }, window.location.origin);
  }, []);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && event.data?.type === "plato:preview-ready") send();
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [send]);

  useEffect(() => {
    let cancelled = false;
    previewStorefrontAction(slug, draft).then((result) => {
      if (cancelled) return;
      setFailed(result.success ? null : result.error);
      if (!result.success) return;
      data.current = result.data;
      send();
    });
    return () => {
      cancelled = true;
    };
  }, [slug, draft, send]);

  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = box.w ? Math.min(1, box.w / width) : 0;

  return (
    <div ref={stage} className="relative h-full min-h-72 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <iframe
        ref={frame}
        src={`/preview/${slug}?page=${page}`}
        title="Theme preview"
        className="origin-top-left border-0"
        style={{ width, height: scale ? box.h / scale : 0, transform: `scale(${scale})` }}
      />
      {failed && <p role="alert" className="absolute inset-x-0 bottom-0 bg-red-50 px-3 py-2 text-xs text-red-700">{failed}</p>}
    </div>
  );
}

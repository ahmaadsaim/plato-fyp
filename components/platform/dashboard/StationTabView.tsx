"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getStoreBrandAction } from "@/app/actions/orders";
import type { PosBrand } from "@/lib/orders/posMenu";
import { KdsBoard } from "@/components/platform/orders/KdsBoard";
import { PosTerminal, usePosMenu } from "@/components/platform/orders/PosTerminal";
import { BrandScope } from "@/components/platform/orders/brand";
import { LiveBadge } from "@/components/platform/orders/LiveBadge";

const COPY = {
  pos: { title: "Point of Sale", text: "Ring up walk-in and dine-in orders from your store's menu, in your store's colours." },
  kds: { title: "Kitchen Display", text: "Every open ticket, online and from the POS, in your store's colours." },
};

/** The till inside the dashboard, in the store's own theme. */
function EmbeddedPos({ slug, onOpenProducts }: { slug: string; onOpenProducts?: () => void }) {
  const { menu, error } = usePosMenu(slug);
  if (!menu) return <p className="p-6 text-sm text-zinc-500">{error ?? "Loading the menu..."}</p>;
  return (
    <BrandScope brand={menu.brand} className="h-full overflow-hidden rounded-2xl border border-zinc-200 p-3 shadow-2xs">
      <PosTerminal slug={slug} menu={menu} onOpenProducts={onOpenProducts} />
    </BrandScope>
  );
}

/** The kitchen display inside the dashboard, in the store's own theme. */
function EmbeddedKds({ slug }: { slug: string }) {
  const [brand, setBrand] = useState<PosBrand | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getStoreBrandAction(slug).then((result) => {
      if (cancelled) return;
      if (result.success) setBrand(result.brand);
      else setError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);
  if (!brand) return <p className="p-6 text-sm text-zinc-500">{error ?? "Loading..."}</p>;
  return (
    <BrandScope brand={brand} className="h-full overflow-hidden rounded-2xl border border-zinc-200 p-3 shadow-2xs">
      <KdsBoard slug={slug} />
    </BrandScope>
  );
}

/** The POS or kitchen display inside the dashboard, with a link that opens it full screen on its own page. */
export function StationTabView({ kind, slug, onOpenProducts }: { kind: "pos" | "kds"; slug: string; onOpenProducts?: () => void }) {
  const href = `/dashboard/${encodeURIComponent(slug)}/${kind}`;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900">{COPY[kind].title}</h2>
          <p className="text-xs text-zinc-500">{COPY[kind].text}</p>
        </div>
        <div className="flex items-center gap-2">
          <LiveBadge />
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-bold text-lime-400 shadow-xs hover:bg-zinc-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open full screen
          </a>
        </div>
      </div>
      <div className="h-[calc(100dvh-13rem)] min-h-[32rem]">
        {kind === "pos" ? <EmbeddedPos slug={slug} onOpenProducts={onOpenProducts} /> : <EmbeddedKds slug={slug} />}
      </div>
    </div>
  );
}

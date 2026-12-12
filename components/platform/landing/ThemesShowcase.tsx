"use client";

import React from "react";
import { ArrowDown, Smartphone } from "lucide-react";
import type { ThemeSummary } from "@/lib/theme/types";
import { ThemeThumbnail } from "@/components/platform/dashboard/ThemeThumbnail";
import { SectionHeading } from "./shared";
import { isDesignId, LOOK_ORDER, LOOKS, PREVIEW_ANCHOR, previewDesign, type DesignId } from "./storeLooks";

/** Seconds each card takes to drift past, so the pace stays the same however many designs there are. */
const SECONDS_PER_CARD = 5;
/** Copies of the list in each half of the loop, so even four cards fill a wide screen. */
const COPIES_PER_HALF = 2;

/** A design drawn from its colours alone, for when the theme catalogue can't be read. */
function fallbackTheme(id: DesignId): ThemeSummary {
  const look = LOOKS[id];
  return {
    id: look.themeId,
    name: look.name,
    version: "1.0.0",
    description: look.description,
    design: id,
    tokens: {
      colors: {
        primary: look.c.primary,
        secondary: look.c.ink,
        button: look.c.primary,
        buttonText: look.c.onPrimary,
        card: look.c.card,
        background: look.c.bg,
        surface: look.c.surface,
        text: look.c.ink,
      },
    },
  } as ThemeSummary;
}

/**
 * The designs an owner can pick in the dashboard, drifting steadily sideways. Picking one scrolls to
 * the phones in "For your customers" and shows the ordering site in that design.
 */
export function ThemesShowcase({ themes = [] }: { themes?: ThemeSummary[] }) {
  const designs = LOOK_ORDER.map(
    (id) => themes.find((theme) => isDesignId(theme.design) && theme.design === id) ?? fallbackTheme(id)
  );
  const half = Array.from({ length: COPIES_PER_HALF }, () => designs).flat();

  return (
    <section id="designs" className="py-24 md:py-28 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <SectionHeading
          align="left"
          eyebrow="Store designs"
          title="A storefront that looks like your restaurant"
          text="Four designs made for food, from burger joints to fine dining. Change colours, fonts and photos any time, no code."
        />
        <a
          href={`#${PREVIEW_ANCHOR}`}
          onClick={() => previewDesign(LOOK_ORDER[0])}
          className="btn-animate-dark shrink-0 self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Preview on a phone
          <ArrowDown className="h-4 w-4" />
        </a>
      </div>

      {/* Drawn twice over so the row can loop without a gap; hovering pauses it so a card can be picked. */}
      <div className="landing-marquee-row mt-12 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        <ul className="landing-marquee flex w-max gap-5 py-2" style={{ animationDuration: `${half.length * SECONDS_PER_CARD}s` }}>
          {[...half, ...half].map((theme, i) => {
            const copy = i >= designs.length;
            const id = theme.design as DesignId;
            return (
              <li key={`${theme.id}-${i}`} aria-hidden={copy || undefined} className="w-[280px] shrink-0">
                <a
                  href={`#${PREVIEW_ANCHOR}`}
                  tabIndex={copy ? -1 : undefined}
                  onClick={() => previewDesign(id)}
                  className="group/theme flex h-full flex-col rounded-3xl border border-zinc-200 bg-white p-2 transition-colors hover:border-zinc-400"
                >
                  <span className="relative block overflow-hidden rounded-2xl ring-1 ring-zinc-900/5 [&>span:first-child]:h-44">
                    <ThemeThumbnail theme={theme} />
                  </span>
                  <span className="flex flex-1 flex-col px-2.5 pt-3.5 pb-2.5">
                    <span className="flex items-center gap-2">
                      <span className="flex overflow-hidden rounded-full ring-1 ring-zinc-900/10">
                        {[LOOKS[id].c.primary, LOOKS[id].c.ink, LOOKS[id].c.surface].map((color) => (
                          <span key={color} className="h-3 w-1.5" style={{ backgroundColor: color }} />
                        ))}
                      </span>
                      <span className="text-[15px] font-semibold text-zinc-900">{theme.name}</span>
                    </span>
                    <span className="mt-1 block text-xs text-zinc-500 line-clamp-2 leading-snug">{theme.description}</span>
                    {/* The description runs one or two lines; the button stays on the card's bottom edge. */}
                    <span className="mt-auto pt-3"><span className="inline-flex items-center gap-1.5 self-start rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors group-hover/theme:bg-lime-400 group-hover/theme:text-zinc-900">
                      <Smartphone className="h-3.5 w-3.5" />
                      Preview
                    </span></span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

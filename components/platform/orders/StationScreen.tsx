"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import type { PosBrand, PosMenu } from "@/lib/orders/posMenu";
import { rememberStore } from "@/lib/selected-store";
import { BrandLogo, BrandScope } from "./brand";
import { KdsBoard } from "./KdsBoard";
import { PosTerminal } from "./PosTerminal";

type Props = { slug: string } & ({ kind: "pos"; menu: PosMenu } | { kind: "kds"; brand: PosBrand });

/**
 * The till or the kitchen display on its own page, filling the screen, dressed like the store's
 * website: its logo, colours and fonts, in a plainer layout made for tapping.
 */
export function StationScreen(props: Props) {
  const { slug, kind } = props;
  const brand = props.kind === "pos" ? props.menu.brand : props.brand;
  const [isFullscreen, setFullscreen] = useState(false);
  const [sound, setSound] = useState(false);
  const [clock, setClock] = useState("");

  useEffect(() => {
    rememberStore(slug);
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    const tick = () => setClock(new Date().toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }));
    tick();
    const timer = setInterval(tick, 15000);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      clearInterval(timer);
    };
  }, [slug]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const control =
    "flex h-9 items-center gap-1.5 rounded-[var(--pos-radius-btn)] px-2.5 text-xs font-semibold text-[color:var(--pos-muted)] hover:bg-[var(--pos-soft)] hover:text-[color:var(--pos-text)] cursor-pointer";

  return (
    <BrandScope brand={brand} className="flex h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[color:var(--pos-line)] bg-[var(--pos-card)] px-3 sm:px-5">
        <Link href="/dashboard" data-texture-disabled className={control} title="Back to the dashboard">
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>
        <span className="h-6 w-px bg-[var(--pos-line)]" />
        <BrandLogo brand={brand} className="h-10 w-10 shrink-0 text-lg" />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold leading-tight" style={{ fontFamily: "var(--pos-heading)" }}>{brand.name}</h1>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--pos-muted)]">{kind === "pos" ? "Point of Sale" : "Kitchen Display"}</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {kind === "kds" && (
            <span className="mr-1 flex items-center gap-1.5 rounded-full bg-[var(--pos-soft)] px-3 py-1 text-[11px] font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--pos-btn)] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--pos-btn)]" />
              </span>
              Live
            </span>
          )}
          {clock && <span className="hidden px-2 text-sm font-bold tabular-nums sm:block">{clock}</span>}
          {kind === "kds" && (
            <button
              type="button"
              data-texture-disabled
              onClick={() => setSound((on) => !on)}
              aria-pressed={sound}
              title={sound ? "Mute new ticket sound" : "Ring when a new ticket arrives"}
              className={control}
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}
          <button type="button" data-texture-disabled onClick={toggleFullscreen} title={isFullscreen ? "Leave full screen" : "Full screen"} className={control}>
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Exit full screen" : "Full screen"}</span>
          </button>
        </div>
      </header>
      <main className="min-h-0 flex-1 p-3 sm:p-5">
        {props.kind === "pos" ? <PosTerminal slug={slug} menu={props.menu} /> : <KdsBoard slug={slug} sound={sound} />}
      </main>
    </BrandScope>
  );
}

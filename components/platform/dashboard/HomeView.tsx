"use client";

import React, { useRef } from "react";
import { Composer } from "./Composer";
import { FOOD } from "../landing/foodPhotos";
import type { Panel } from "@/lib/access/panels";

export interface AssistantRequest {
  prompt: string;
  /** A photo or PDF of a printed menu, when one was attached. */
  menuCard?: File;
  /** A picture of a site or brand to make a theme from. */
  reference?: File;
}

export function HomeView({
  userName,
  storeName,
  storeUrl,
  canOpen,
  onAsk,
  onAddProduct,
  onChooseTheme,
}: {
  userName: string;
  storeName: string;
  storeUrl: string;
  canOpen: (panel: Panel) => boolean;
  onAsk: (request: AssistantRequest) => void;
  onAddProduct: () => void;
  onChooseTheme: () => void;
}) {
  const cardFileRef = useRef<HTMLInputElement>(null);
  const canSell = canOpen("restaurant-menu");
  const canDesign = canOpen("restaurant-theme");

  return (
    <div className="max-w-4xl mx-auto pt-16 pb-12">
      <h1 className="text-center text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 leading-snug">
        Welcome back, {userName}
        <br />
        {canSell || canDesign ? "Let’s set up" : "You’re working in"}{" "}
        <a
          href={storeUrl}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-dotted decoration-2 underline-offset-8 decoration-zinc-400 hover:decoration-lime-500 transition-colors"
        >
          {storeName}
        </a>
      </h1>

      <div className="mt-10 max-w-2xl mx-auto">
        <Composer
          placeholder="Help me get started"
          canOpen={canOpen}
          onAddProduct={onAddProduct}
          onSubmit={({ prompt, file, kind }) =>
            onAsk({ prompt, menuCard: kind === "menu" ? file : undefined, reference: kind === "reference" ? file : undefined })
          }
        />
      </div>

      {(canSell || canDesign) && <h2 className="mt-16 mb-4 text-sm font-semibold text-zinc-900">Start building your store</h2>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {canSell && <SetupCard
          title="Add something to sell"
          text="A name, a price and a photo is enough to start selling. Add detail later."
          action="Add product"
          onAction={onAddProduct}
        >
          {/* eslint-disable @next/next/no-img-element */}
          <img src="/classic-beef-burger.png" alt="" className="absolute -left-4 top-4 w-24 h-24 rounded-2xl object-cover -rotate-12" />
          <img src={FOOD.pepperoniPizza} alt="" className="absolute -right-4 bottom-2 w-24 h-24 rounded-2xl object-cover rotate-12" />
          {/* eslint-enable @next/next/no-img-element */}
          <span className="relative w-24 h-24 rounded-2xl border border-dashed border-zinc-300 bg-white shadow-md flex items-center justify-center text-2xl text-zinc-400">
            +
          </span>
        </SetupCard>}

        {canSell && <SetupCard
          title="Import your menu card"
          text="Attach a photo of your printed menu to add many items at once."
          action="Upload menu card"
          onAction={() => cardFileRef.current?.click()}
        >
          <span className="relative w-28 h-32 rounded-lg bg-white shadow-md -rotate-6 p-3 space-y-2">
            <span className="block text-[9px] font-black tracking-widest text-zinc-800 text-center">MENU</span>
            {[80, 65, 90, 55, 75].map((width) => (
              <span key={width} className="flex justify-between gap-2">
                <span className="h-1.5 rounded bg-zinc-200" style={{ width: `${width / 1.6}%` }} />
                <span className="h-1.5 w-4 rounded bg-lime-300" />
              </span>
            ))}
          </span>
        </SetupCard>}

        {canDesign && <SetupCard
          title="Choose your store design"
          text="Start with a free theme. You can refine it once you are selling."
          action="Choose theme"
          onAction={onChooseTheme}
        >
          <span className="relative rounded-2xl bg-white shadow-md p-4 flex items-center gap-4">
            <span className="flex flex-col gap-1.5">
              <span className="w-5 h-5 rounded bg-orange-500" />
              <span className="w-5 h-5 rounded bg-lime-500" />
              <span className="w-5 h-5 rounded bg-zinc-800" />
            </span>
            <span className="w-16 h-16 rounded-xl bg-zinc-900 text-white flex items-center justify-center text-2xl font-bold">
              Aa
            </span>
          </span>
        </SetupCard>}
      </div>
      <input
        ref={cardFileRef}
        type="file"
        accept="image/*,application/pdf"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onAsk({ prompt: "Add the items on my menu card", menuCard: file });
          e.target.value = "";
        }}
      />
    </div>
  );
}

function SetupCard({
  title,
  text,
  action,
  onAction,
  children,
}: {
  title: string;
  text: string;
  action: string;
  onAction: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-zinc-200 bg-white p-2 flex flex-col shadow-xs">
      <div aria-hidden="true" className="relative h-40 rounded-2xl bg-zinc-100 overflow-hidden flex items-center justify-center">
        {children}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
        <p className="mt-1 text-xs text-zinc-500 leading-relaxed">{text}</p>
        <button
          type="button"
          onClick={onAction}
          className="mt-4 self-start px-3.5 py-1.5 rounded-full border border-zinc-200 text-xs font-semibold text-zinc-900 hover:bg-zinc-50 cursor-pointer shadow-2xs"
        >
          {action}
        </button>
      </div>
    </section>
  );
}

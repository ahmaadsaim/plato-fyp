"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { DarkBackdrop, trackCursorGlow } from "@/components/ui/DarkBackdrop";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "#how-it-works", label: "How it works" },
      { href: "#features", label: "Dashboard" },
      { href: "#designs", label: "Store designs" },
      { href: "#ai", label: "Plato AI" },
      { href: "#pricing", label: "Pricing" },
    ],
  },
  {
    title: "Get started",
    links: [
      { href: "/signup", label: "Create a store" },
      { href: "/login", label: "Log in" },
      { href: "/demo", label: "Design gallery" },
      { href: "#faq", label: "FAQ" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "#privacy", label: "Privacy Policy" },
      { href: "#terms", label: "Terms of Service" },
      { href: "#security", label: "Security" },
    ],
  },
];

export function Footer() {
  return (
    <footer onPointerMove={trackCursorGlow} className="group/glow relative isolate overflow-hidden text-zinc-400">
      <DarkBackdrop glowSize={420} />
      <div className="max-w-6xl mx-auto px-5 pt-16 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_2fr] gap-12">
          <div className="max-w-sm">
            <p className="text-2xl font-semibold tracking-tight text-white leading-snug">
              Online ordering, menus and sales for restaurants, from one simple dashboard.
            </p>
            <Link
              href="/signup"
              className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-lime-400 px-5 py-2.5 text-sm font-bold text-zinc-900 hover:bg-lime-300 transition-colors"
            >
              Create your store <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{column.title}</p>
                <ul className="space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-zinc-300 hover:text-lime-400 transition-colors">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <Link href="/" aria-label="Plato home" className="mt-16 inline-block">
          <PlatoWordmark className="h-16 sm:h-24 w-auto text-lime-400" />
        </Link>

        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>© 2026 Plato. All rights reserved.</p>
          <p className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-500" />
            Made for restaurants
          </p>
        </div>
      </div>
    </footer>
  );
}

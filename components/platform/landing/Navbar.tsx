"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X, LogOut, LayoutDashboard, ChevronDown, ArrowRight } from "lucide-react";
import { useAuth } from "./AuthContext";
import { SignOutForm } from "@/components/platform/auth/SignOutForm";
import { PlatoWordmark } from "@/components/ui/PlatoWordmark";
import { DarkBackdrop, trackCursorGlow } from "@/components/ui/DarkBackdrop";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#designs", label: "Designs" },
  { href: "#ai", label: "Plato AI" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

/** The dashboard's top bar: dark, lime-tinted, with the cursor light and the Plato wordmark. */
export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    const refreshRestoredPage = (event: PageTransitionEvent) => {
      if (event.persisted) router.refresh();
    };
    window.addEventListener("pageshow", refreshRestoredPage);
    return () => window.removeEventListener("pageshow", refreshRestoredPage);
  }, [router]);

  // Close user dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      onPointerMove={trackCursorGlow}
      className="group/glow sticky top-0 z-40 w-full h-16 px-5 sm:px-10 lg:px-16 grid grid-cols-[auto_1fr_auto] items-center gap-4"
    >
      <DarkBackdrop bar />

      <Link href="/" aria-label="Plato home" className="justify-self-start rounded-lg">
        <PlatoWordmark className="h-8 w-auto text-lime-400" />
      </Link>

      {/* Desktop links */}
      <nav aria-label="Sections" className="hidden lg:flex items-center justify-center gap-1">
        {NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap px-2.5 xl:px-3 py-1.5 rounded-lg text-[13px] font-semibold text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="justify-self-end flex items-center gap-2">
        {isAuthenticated && user ? (
          <div className="relative hidden md:block" ref={userMenuRef}>
            <button
              type="button"
              data-texture-disabled
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              aria-expanded={userDropdownOpen}
              className="flex items-center gap-2.5 h-11 pl-1 pr-3 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-lime-400 text-zinc-900 flex items-center justify-center text-xs font-bold">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[120px] truncate text-xs font-semibold text-white">{user.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-zinc-200 shadow-xl p-2 z-50">
                <div className="px-3 py-2 border-b border-zinc-100">
                  <p className="text-xs font-bold text-zinc-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-zinc-500 truncate">{user.email}</p>
                </div>
                <div className="py-1">
                  <Link
                    href="/dashboard"
                    onClick={() => setUserDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Restaurant Dashboard</span>
                  </Link>
                </div>
                <div className="pt-1 border-t border-zinc-100">
                  <SignOutForm
                    size="text"
                    className="flex w-full items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 transition-colors cursor-pointer disabled:cursor-wait"
                  >
                    <LogOut className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Sign out</span>
                  </SignOutForm>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3 py-2 rounded-lg text-[13px] font-semibold text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 rounded-full bg-lime-400 hover:bg-lime-300 px-4 py-2 text-[13px] font-bold text-zinc-900 transition-colors"
            >
              <span>Get started</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </>
        )}

        <button
          type="button"
          data-texture-disabled
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Toggle navigation"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden absolute top-full inset-x-3 sm:inset-x-6 mt-6 p-2 rounded-2xl bg-white border border-zinc-200 shadow-xl space-y-1">
          {isAuthenticated && user && (
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 p-1.5 mb-1 rounded-xl bg-zinc-100 text-[13px] font-semibold text-zinc-900"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-lime-400">
                <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
              </span>
              Dashboard · {user.name.split(" ")[0]}
            </Link>
          )}
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 mt-1 border-t border-zinc-200">
            {isAuthenticated ? (
              <SignOutForm
                size="text"
                className="flex w-full items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition-colors cursor-pointer disabled:cursor-wait"
              >
                <LogOut className="h-4 w-4 text-zinc-500" />
                <span>Sign out</span>
              </SignOutForm>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

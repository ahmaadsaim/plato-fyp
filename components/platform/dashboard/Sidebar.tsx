"use client";

import React, { useState } from "react";
import {
  ChartNoAxesColumn,
  ChefHat,
  ChevronLeft,
  Monitor,
  ReceiptText,
  ChevronRight,
  House,
  Images,
  type LucideIcon,
  Package,
  Palette,
  Plug,
  Settings,
  Store,
  Users,
} from "lucide-react";
import type { DashboardTab } from "./DashboardView";

/** Screens of the store that is open (switching store happens in the header). */
const STORE_LINKS: { tab: DashboardTab; label: string; icon: LucideIcon }[] = [
  { tab: "home", label: "Home", icon: House },
  { tab: "restaurant-menu", label: "Products", icon: Package },
  { tab: "orders", label: "Orders", icon: ReceiptText },
  { tab: "sales", label: "Sales", icon: ChartNoAxesColumn },
  { tab: "kds", label: "Kitchen Display", icon: ChefHat },
  { tab: "pos", label: "Point of Sale", icon: Monitor },
  { tab: "restaurant-media", label: "Image Library", icon: Images },
  { tab: "restaurant-theme", label: "Theme & Design", icon: Palette },
  { tab: "restaurant-details", label: "Store Details", icon: Store },
  { tab: "integrations", label: "Integrations", icon: Plug },
  { tab: "staff", label: "Staff & Roles", icon: Users },
];

export function Sidebar({
  activeTab,
  hasStore,
  canOpen,
  isCollapsed,
  isMobileOpen,
  onNavigate,
  onToggle,
}: {
  /** Null when the person's role opens nothing. */
  activeTab: DashboardTab | null;
  hasStore: boolean;
  /** Panels the person's role does not open are left out. */
  canOpen: (tab: DashboardTab) => boolean;
  /** Hidden on wide screens. */
  isCollapsed: boolean;
  /** Shown over the page on narrow screens. */
  isMobileOpen: boolean;
  onNavigate: (tab: DashboardTab) => void;
  onToggle: () => void;
}) {
  // No sliding until the tab is used, so a sidebar remembered as closed doesn't slide shut on every load.
  const [animate, setAnimate] = useState(false);

  const link = (tab: DashboardTab, label: string, Icon: LucideIcon) => {
    const isActive = activeTab === tab;
    return (
      <button
        key={tab}
        type="button"
        data-texture-disabled
        disabled={!hasStore && tab !== "home" && tab !== "general-settings"}
        aria-current={isActive ? "page" : undefined}
        onClick={() => onNavigate(tab)}
        className={`group w-full flex items-center gap-3 p-1.5 rounded-xl text-[13px] font-semibold transition-[background-color,color,transform] duration-200 ease-out enabled:active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          isActive ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 enabled:hover:text-zinc-900 enabled:hover:bg-zinc-50"
        }`}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-lg transition-[background-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            isActive ? "bg-zinc-900 text-lime-400 shadow-sm scale-100" : "text-zinc-400 group-enabled:group-hover:text-zinc-900 group-enabled:group-hover:scale-110"
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </span>
        <span className="transition-transform duration-200 ease-out group-enabled:group-hover:translate-x-0.5">{label}</span>
      </button>
    );
  };

  return (
    <>
      {/* Keeps the page clear of the fixed sidebar on wide screens. */}
      <div
        aria-hidden="true"
        className={`hidden md:block flex-shrink-0 ${animate ? "transition-[width] duration-300 ease-out" : ""} ${isCollapsed ? "w-0" : "w-64"}`}
      />

      {/* Fixed to the window: the header scrolls away above it and the links stay where they are.
          `invisible` keeps the hidden links out of the keyboard order. */}
      <aside
        id="dashboard-sidebar"
        className={`peer fixed inset-y-0 left-0 z-30 w-64 pt-16 bg-white border-r border-zinc-200 md:shadow-none ${animate ? "transition-[translate,visibility] duration-300 ease-out" : ""} ${
          isMobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full max-md:invisible"
        } ${isCollapsed ? "md:-translate-x-full md:invisible" : "md:translate-x-0"}`}
      >
        <nav aria-label="Dashboard" className="h-full p-3 pt-5 flex flex-col">
          <div className="min-h-0 space-y-1 overflow-y-auto">{STORE_LINKS.filter((item) => canOpen(item.tab)).map((item) => link(item.tab, item.label, item.icon))}</div>
          {canOpen("general-settings") && (
            <div className="mt-auto pt-3 border-t border-zinc-200">
              {link("general-settings", "General Settings", Settings)}
            </div>
          )}
        </nav>
      </aside>

      {/* Open and close tab, half way down the sidebar's edge. While the sidebar is open it appears only
          when the sidebar is pointed at (always on touch screens, which cannot hover). */}
      <button
        type="button"
        data-texture-disabled
        onClick={() => {
          setAnimate(true);
          onToggle();
        }}
        aria-label="Show or hide the sidebar"
        aria-controls="dashboard-sidebar"
        title="Show or hide the sidebar"
        className={`fixed top-1/2 -translate-y-1/2 z-30 flex h-14 w-6 items-center justify-center rounded-r-xl border border-l-0 border-zinc-200 bg-white text-zinc-500 shadow-md hover:text-zinc-900 cursor-pointer duration-300 ease-out ${animate ? "transition-[left,color,opacity]" : "transition-opacity"} ${
          isMobileOpen ? "left-64" : "left-0"
        } ${
          isCollapsed
            ? "md:left-0"
            : "md:left-64 md:[@media(hover:hover)]:opacity-0 peer-hover:!opacity-100 hover:!opacity-100 focus-visible:!opacity-100"
        }`}
      >
        {isMobileOpen ? <ChevronLeft className="w-4 h-4 md:hidden" /> : <ChevronRight className="w-4 h-4 md:hidden" />}
        {isCollapsed ? (
          <ChevronRight className="hidden w-4 h-4 md:block" />
        ) : (
          <ChevronLeft className="hidden w-4 h-4 md:block" />
        )}
      </button>
    </>
  );
}

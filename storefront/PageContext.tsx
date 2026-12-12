"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import type { TrackedOrder } from "@/lib/orders/track";

/** Which page of the website is being drawn, and the dish it is about when it is a product page. */
export interface PageInfo {
  page: string;
  productId?: string;
  /** The order shown on the tracking page. */
  track?: TrackedOrder;
}

const PageContext = createContext<PageInfo>({ page: "home" });
export const PageProvider = PageContext.Provider;
export const usePage = () => useContext(PageContext);

const noSubscription = () => () => {};
const readTenant = () => new URLSearchParams(window.location.search).get("tenant");

/**
 * Makes links that keep local development's `?tenant=` (on a real subdomain there is none),
 * so a click does not land on another store.
 */
export function useStoreHref() {
  // The server snapshot keeps the first render identical to the server's.
  const tenant = useSyncExternalStore(noSubscription, readTenant, () => null);
  return (path: string) => (tenant ? `${path}${path.includes("?") ? "&" : "?"}tenant=${encodeURIComponent(tenant)}` : path);
}

/** "" on the home page (links are just `#menu-section`), the home page's address elsewhere. */
export function useHomePrefix() {
  const { page } = usePage();
  const href = useStoreHref();
  return page === "home" ? "" : href("/");
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getOrdersAction, updateOrderStatusAction } from "@/app/actions/orders";
import type { OrdersData, OrderStatus, SaleOrder } from "@/lib/orders/repository";

type Result<T> = { success: true; data: T } | { success: false; error: string };

/**
 * Loads something about the store's orders and loads it again the moment an order arrives or changes.
 * The server sends "changed" down a live line, so nothing waits for a timer.
 */
export function useLiveData<T>(slug: string, load: (slug: string) => Promise<Result<T>>, onData?: (data: T) => void) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  const onDataRef = useRef(onData);
  useEffect(() => {
    loadRef.current = load;
    onDataRef.current = onData;
  });

  const refresh = useCallback(async () => {
    const result = await loadRef.current(slug);
    if (!result.success) return setError(result.error);
    setError(null);
    onDataRef.current?.(result.data);
    setData(result.data);
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    const run = () => !cancelled && void refresh();
    run();
    const live = new EventSource(`/api/sales/stream?slug=${encodeURIComponent(slug)}`);
    live.onmessage = (event) => event.data === "changed" && run();
    // After a dropped connection the browser reconnects by itself; catch up on what was missed.
    live.onopen = run;
    // A slow check as a safety net, for example when a proxy blocks the live line.
    const timer = setInterval(run, 60000);
    return () => {
      cancelled = true;
      live.close();
      clearInterval(timer);
    };
  }, [slug, refresh]);

  return { data, error, setError, refresh };
}

/** The store's orders, live, with a way to move an order to another stage. */
export function useLiveOrders(slug: string) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const { data, error, setError, refresh } = useLiveData<OrdersData>(slug, getOrdersAction, (next) => {
    const ids = new Set(next.orders.map((o) => o.id));
    // After the first load, anything not seen before arrived while the page was open.
    if (seen.current) {
      const arrived = [...ids].filter((id) => !seen.current!.has(id));
      if (arrived.length) setFresh((current) => new Set([...current, ...arrived]));
    }
    seen.current = ids;
  });

  const move = async (order: SaleOrder, status: OrderStatus) => {
    setBusy(order.id);
    const result = await updateOrderStatusAction(slug, order.id, status);
    if (!result.success) setError(result.error);
    await refresh();
    setBusy(null);
  };

  const markSeen = (id: string) =>
    setFresh((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });

  return { data, error, busy, fresh, move, markSeen };
}

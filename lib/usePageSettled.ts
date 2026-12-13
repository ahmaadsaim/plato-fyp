"use client";

import { useSyncExternalStore } from "react";

/**
 * Entrance animations that start while a freshly loaded page is still busy (React taking over the
 * page, scripts and styles arriving) drop frames and look jerky. This waits until that work is done,
 * or about half a second after React takes over at the most, then reports the page as settled.
 * Components mark only their own waiting parts (a class or data-waiting): a class on <html> would make
 * the browser restyle the whole page at the worst moment. After the first settle, later screens
 * animate straight away.
 */
let settled = false;
let watching = false;
const listeners = new Set<() => void>();

function markSettled() {
  if (settled) return;
  settled = true;
  listeners.forEach((notify) => notify());
}

function watch() {
  if (watching) return;
  watching = true;
  // Never hold the page back for long, even if it stays busy.
  window.setTimeout(markSettled, 450);
  // Two frames: the page as the server sent it has been drawn once.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(markSettled, { timeout: 700 });
      else window.setTimeout(markSettled, 150);
    })
  );
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  watch();
  return () => {
    listeners.delete(notify);
  };
}

export function usePageSettled() {
  return useSyncExternalStore(
    subscribe,
    () => settled,
    () => false
  );
}

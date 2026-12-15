import type React from "react";

/**
 * The dark, lime-tinted surface of the dashboard header, and the faint light that follows the cursor over it.
 * The parent needs `relative`, `isolate` (or its own stacking context), a `group/glow` class and
 * `onPointerMove={trackCursorGlow}`.
 */

/** Moves the cursor light to where the pointer is inside the element. */
export function trackCursorGlow(e: React.PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--glow-x", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--glow-y", `${e.clientY - box.top}px`);
}

/**
 * The bar's subtle lime-tinted gradient, as one background class. Use it on dark containers (cards, tiles,
 * panels, page backgrounds) in place of a flat black; dark buttons stay flat.
 */
export const DARK_SURFACE =
  "bg-[radial-gradient(60%_220%_at_8%_0%,rgba(132,204,22,0.20),transparent_70%),radial-gradient(50%_200%_at_95%_100%,rgba(132,204,22,0.12),transparent_70%),linear-gradient(110deg,#09090b_0%,#1c1c21_50%,#0f140a_100%)]";

/** Hangs 1rem below a 4rem bar, masked into two inward-curving corners. */
const BAR_MASK =
  "-bottom-4 [mask:linear-gradient(#000,#000)_top/100%_4rem_no-repeat,radial-gradient(circle_at_100%_100%,transparent_calc(1rem-0.5px),#000_1rem)_left_bottom/1rem_1rem_no-repeat,radial-gradient(circle_at_0_100%,transparent_calc(1rem-0.5px),#000_1rem)_right_bottom/1rem_1rem_no-repeat]";

export function DarkBackdrop({
  bar = false,
  glowSize = 160,
  className = "",
}: {
  /** Shape it like the dashboard header bar, with the curved corners below. */
  bar?: boolean;
  /** Radius of the cursor light, in pixels. */
  glowSize?: number;
  className?: string;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 -z-20 ${DARK_SURFACE} ${bar ? BAR_MASK : "bottom-0"} ${className}`}
      />
      <span
        aria-hidden="true"
        style={{ "--glow-size": `${glowSize}px` } as React.CSSProperties}
        className={`pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover/glow:opacity-100 bg-[radial-gradient(var(--glow-size)_circle_at_var(--glow-x,50%)_var(--glow-y,50%),rgba(255,255,255,0.07),transparent_100%)] ${className}`}
      />
    </>
  );
}

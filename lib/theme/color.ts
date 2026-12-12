/** Colour maths for checking that a theme is readable. Plain functions, safe anywhere. */

export const HEX = /^#[0-9a-f]{6}$/i;

export function toRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 (none) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Mixes `from` towards `to` by `amount` (0 to 1). */
export function mix(from: string, to: string, amount: number): string {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as [number, number, number]);
}

/** Near-black or white, whichever reads better on `background`. */
export function readableOn(background: string): string {
  return contrast("#111111", background) >= contrast("#FFFFFF", background) ? "#111111" : "#FFFFFF";
}

/** Moves `color` towards black or white, in small steps, until it reads on every background. */
export function makeReadable(color: string, backgrounds: string[], ratio: number): string | null {
  const ok = (candidate: string) => backgrounds.every((bg) => contrast(candidate, bg) >= ratio);
  if (ok(color)) return color;
  for (const target of [readableOn(backgrounds[0]), "#111111", "#FFFFFF"]) {
    for (let step = 1; step <= 20; step++) {
      const candidate = mix(color, target, step / 20);
      if (ok(candidate)) return candidate;
    }
  }
  return null;
}

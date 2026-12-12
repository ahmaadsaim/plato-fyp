import type { ThemeTokens } from "./types";

export type FontStyle = "sans" | "serif" | "display" | "geometric";

/** The editable colours and font choice a theme starts with. Safe to import in client components. */
export function themePalette(tokens: ThemeTokens) {
  const { colors, typography } = tokens;
  const font = typography?.fontFamily ?? "";
  const fontStyle: FontStyle = font.includes("Georgia")
    ? "serif"
    : font.includes("Outfit")
      ? "display"
      : font.includes("Plus Jakarta")
        ? "geometric"
        : "sans";

  return {
    primary: colors.primary,
    secondary: colors.secondary,
    button: colors.button || colors.primary,
    buttonText: colors.buttonText || "#FFFFFF",
    card: colors.card || colors.surfaceCard || "#FFFFFF",
    background: colors.background,
    text: colors.text,
    fontStyle,
  };
}

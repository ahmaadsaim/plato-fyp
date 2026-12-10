import { Archivo_Black, Cormorant_Garamond, Fraunces, Oswald, Space_Grotesk } from "next/font/google";

// Not preloaded: a visitor only downloads the fonts their store's design actually uses.
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald", preload: false });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  preload: false,
});
const archivo = Archivo_Black({ subsets: ["latin"], weight: "400", variable: "--font-archivo", preload: false });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", preload: false });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", preload: false });

/** Class names that make every theme font available as a CSS variable. */
export const fontVariables = [oswald, cormorant, archivo, grotesk, fraunces].map((f) => f.variable).join(" ");

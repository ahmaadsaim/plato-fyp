import React from "react";
import Image, { type ImageProps } from "next/image";

type PicProps = Omit<ImageProps, "width" | "height" | "alt"> & {
  alt?: string;
  /** About how many CSS pixels wide the picture is drawn; it is sent at that size (and twice it for sharp screens). */
  size?: number;
};

/**
 * A food photo on the landing page. The source files are ~1 MB, 1024px PNGs while the page draws them at
 * 30–250px, so they go through the image optimizer: resized, sent as WebP or AVIF, and loaded only as they
 * near the screen. The class still decides the drawn size and cropping (h-*, w-*, object-cover).
 */
export function Pic({ alt = "", size = 96, ...props }: PicProps) {
  return <Image alt={alt} width={size} height={size} {...props} />;
}

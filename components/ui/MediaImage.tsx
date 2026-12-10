"use client";

import Image, { type ImageProps } from "next/image";
import { imageUrl, isCloudinaryUrl } from "@/lib/media/url";

/**
 * next/image, except that Cloudinary pictures are resized by Cloudinary's CDN instead of being
 * processed a second time by Next.js. Everything else behaves as before.
 */
export default function MediaImage(props: ImageProps) {
  const { src } = props;
  if (typeof src !== "string" || !isCloudinaryUrl(src)) {
    // eslint-disable-next-line jsx-a11y/alt-text -- alt arrives through props
    return <Image {...props} />;
  }

  // `unoptimized` is for outside addresses; here it would send the full-size file to every screen.
  // eslint-disable-next-line jsx-a11y/alt-text -- alt arrives through props
  return <Image {...props} unoptimized={false} loader={({ width }) => imageUrl(src, width)} />;
}

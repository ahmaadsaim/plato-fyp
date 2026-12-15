"use client";

import React, { useRef } from "react";

const MAX_EDGE = 512;

/** Shrinks the chosen picture (SVG included) to a small image that fits in a save request. */
async function toLogoDataUrl(file: File, maxEdge: number): Promise<string> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    // An SVG without its own size reports zero.
    const width = image.naturalWidth || maxEdge;
    const height = image.naturalHeight || maxEdge;
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    // WebP keeps transparency; browsers that cannot write it return PNG.
    return canvas.toDataURL("image/webp", 0.9);
  } finally {
    URL.revokeObjectURL(source);
  }
}

/** "Upload logo" button for a file from the owner's computer or phone. */
export function LogoFileButton({
  label,
  disabled,
  maxEdge = MAX_EDGE,
  onPick,
}: {
  label: string;
  disabled?: boolean;
  /** Longest side of the saved picture, in pixels. */
  maxEdge?: number;
  onPick: (dataUrl: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer disabled:opacity-50"
      >
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            onPick(await toLogoDataUrl(file, maxEdge));
          } catch {
            alert("That file could not be read. Use a PNG, JPG, WebP or SVG picture.");
          }
        }}
      />
    </>
  );
}

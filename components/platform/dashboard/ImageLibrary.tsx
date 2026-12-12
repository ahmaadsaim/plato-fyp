"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, LoaderCircle, Trash2, X } from "lucide-react";
import { deleteImageAction, getImageLibraryAction } from "@/app/actions/media";
import { ACCEPTED_TYPES, uploadImage } from "@/lib/media/upload";
import { imageUrl } from "@/lib/media/url";
import type { MediaAsset } from "@/lib/media/types";

/**
 * One store's pictures. With `onSelect` it works as a picker; without, as the library screen
 * where pictures can also be deleted.
 */
export function ImageLibrary({
  slug,
  selectedId,
  onSelect,
}: {
  slug: string;
  selectedId?: string;
  onSelect?: (image: MediaAsset) => void;
}) {
  const [images, setImages] = useState<MediaAsset[] | null>(null);
  const [configured, setConfigured] = useState(true);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getImageLibraryAction(slug).then((result) => {
      if (!result.success) return setError(result.error);
      setConfigured(result.configured);
      setImages(result.images);
    });
  }, [slug]);

  // One at a time, so a phone does not decode many large photos at once.
  const upload = async (files: File[]) => {
    if (!configured || files.length === 0) return;
    setError(null);
    setUploading(files.length);
    const failures: string[] = [];
    for (const file of files) {
      try {
        const image = await uploadImage(slug, file);
        setImages((previous) => [image, ...(previous ?? [])]);
      } catch (err) {
        failures.push((err as Error).message);
      }
      setUploading((count) => count - 1);
    }
    if (failures.length > 0) setError(failures.join(" "));
  };

  const remove = async (image: MediaAsset) => {
    if (!confirm(`Delete "${image.name}" from your library? This cannot be undone.`)) return;
    setError(null);
    const result = await deleteImageAction(slug, image.id);
    if (!result.success) return setError(result.error);
    setImages((previous) => previous?.filter((i) => i.id !== image.id) ?? null);
  };

  return (
    <div className="space-y-4">
      {!configured && (
        <p className="p-3 text-xs rounded-lg bg-amber-50 border border-amber-200 text-amber-800">
          Uploading is not set up yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to
          your .env file, then restart the server.
        </p>
      )}

      <button
        type="button"
        data-texture-disabled
        disabled={!configured || uploading > 0}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (uploading === 0) upload([...e.dataTransfer.files]);
        }}
        className={`w-full flex flex-col items-center gap-1 rounded-2xl border border-dashed p-6 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
          isDragging ? "border-lime-500 bg-lime-50" : "border-zinc-300 bg-white hover:border-lime-500"
        }`}
      >
        {uploading > 0 ? (
          <>
            <LoaderCircle className="w-5 h-5 animate-spin text-lime-700" />
            <span className="text-xs font-bold text-zinc-900">
              Uploading {uploading} {uploading === 1 ? "picture" : "pictures"}…
            </span>
          </>
        ) : (
          <>
            <ImagePlus className="w-5 h-5 text-lime-700" />
            <span className="text-xs font-bold text-zinc-900">Upload pictures</span>
            <span className="text-[11px] text-zinc-500">
              Drop them here or click. JPG, PNG, WebP, AVIF or HEIC up to 20 MB; they are compressed for you.
            </span>
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        multiple
        hidden
        onChange={(e) => {
          upload([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />

      {error && (
        <p role="alert" className="p-3 text-xs rounded-lg bg-red-50 border border-red-200 text-red-700">
          {error}
        </p>
      )}

      {images === null ? (
        !error && <p className="py-6 text-center text-xs text-zinc-500">Loading your pictures…</p>
      ) : images.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">Your library is empty.</p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map((image) => {
            const isSelected = image.id === selectedId;
            const picture = (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl(image.url, 400)}
                alt={image.name}
                loading="lazy"
                decoding="async"
                className="w-full aspect-square object-cover bg-zinc-100"
              />
            );
            return (
              <li
                key={image.id}
                className={`relative rounded-xl border bg-white overflow-hidden ${
                  isSelected ? "border-lime-500 ring-2 ring-lime-500/40" : "border-zinc-200"
                }`}
              >
                {onSelect ? (
                  <button
                    type="button"
                    data-texture-disabled
                    onClick={() => onSelect(image)}
                    aria-label={`Use ${image.name}`}
                    aria-pressed={isSelected}
                    className="block w-full cursor-pointer hover:opacity-80"
                  >
                    {picture}
                  </button>
                ) : (
                  picture
                )}
                {isSelected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-lime-500 text-black flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="flex items-center gap-2 px-2.5 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-zinc-900">{image.name}</span>
                    <span className="block truncate text-[10px] text-zinc-500">
                      {image.width}×{image.height} · {Math.max(1, Math.round(image.bytes / 1024))} KB
                      {image.uses > 0 && ` · in use`}
                    </span>
                  </span>
                  {!onSelect && (
                    <button
                      type="button"
                      onClick={() => remove(image)}
                      aria-label={`Delete ${image.name}`}
                      title={image.uses > 0 ? "In use" : "Delete"}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** The library in a window, for choosing one picture. */
export function ImagePicker({
  slug,
  selectedId,
  onSelect,
  onReset,
  onClose,
}: {
  slug: string;
  selectedId?: string;
  onSelect: (image: MediaAsset) => void;
  /** Offered when a picture has been replaced: go back to the picture the theme came with. */
  onReset?: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose a picture"
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-900">Choose a picture</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {onReset && (
          <button type="button" onClick={onReset} className="rounded-full border border-zinc-200 px-4 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer">
            Use the theme&apos;s own picture
          </button>
        )}
        <ImageLibrary slug={slug} selectedId={selectedId} onSelect={onSelect} />
      </div>
    </div>
  );
}

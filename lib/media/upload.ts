/**
 * Browser side of the upload: shrink the photo, ask our server for a signature, send the file
 * straight to Cloudinary, then have the server record it. The file never passes through our server.
 */
import { createUploadTicketAction, saveUploadAction } from "@/app/actions/media";
import type { MediaAsset, UploadResult } from "./types";

export const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/heic";
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
/** Cloudinary's limit for one image on the free plan. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_EDGE = 2000;

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));

/** Resizes to at most 2000px and re-encodes as WebP; keeps the original if that is not smaller. */
export async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // A format this browser cannot read (often HEIC): Cloudinary converts it instead.
    return file;
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return file;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const compressed = await toBlob(canvas, "image/webp");
  // Browsers that cannot write WebP silently return PNG, which is usually bigger.
  if (!compressed || (compressed.type !== "image/webp" && compressed.size >= file.size)) return file;
  return scale === 1 && compressed.size >= file.size ? file : compressed;
}

export async function uploadImage(slug: string, file: File): Promise<MediaAsset> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new Error(`${file.name} is not a photo. Use JPG, PNG, WebP, AVIF or HEIC.`);
  }
  if (file.size > MAX_INPUT_BYTES) throw new Error(`${file.name} is larger than 20 MB.`);

  const blob = await compressImage(file);
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is still larger than 10 MB.`);

  const start = await createUploadTicketAction(slug);
  if (!start.success) throw new Error(start.error);

  const body = new FormData();
  for (const [key, value] of Object.entries(start.ticket.fields)) body.append(key, value);
  body.append("file", blob, file.name);

  const response = await fetch(start.ticket.endpoint, { method: "POST", body });
  const reply = await response.json();
  if (!response.ok) throw new Error(reply?.error?.message ?? "Cloudinary rejected the upload.");

  const { public_id, version, signature, format, width, height, bytes } = reply as UploadResult;
  const saved = await saveUploadAction(
    slug,
    { public_id, version, signature, format, width, height, bytes },
    file.name.replace(/\.[^.]+$/, "")
  );
  if (!saved.success) throw new Error(saved.error);
  return saved.image;
}

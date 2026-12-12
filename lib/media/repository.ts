import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { deliveryUrl, destroyImage, getCloudinaryConfig, isGenuineUpload, uploadFromServer } from "./cloudinary";
import type { MediaAsset, UploadResult } from "./types";

export class MediaError extends Error {}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** How many places show an image. Dishes removed from the menu do not count. */
const USES = `(
  (SELECT COUNT(*) FROM products p WHERE p.image_id = m.id AND p.archived_at IS NULL) +
  (SELECT COUNT(*) FROM store_settings s WHERE s.logo_id = m.id)
)::int`;

export async function listImages(tenantId: string): Promise<MediaAsset[]> {
  const { rows } = await pool.query(
    `SELECT m.id, m.url, m.name, m.width, m.height, m.bytes, ${USES} AS uses
     FROM media_assets m WHERE m.tenant_id = $1 ORDER BY m.created_at DESC`,
    [tenantId]
  );
  return rows;
}

export async function findImage(tenantId: string, id: string, client: PoolClient | typeof pool = pool) {
  if (!UUID_PATTERN.test(id)) return null;
  const { rows } = await client.query("SELECT id, url FROM media_assets WHERE tenant_id = $1 AND id = $2", [
    tenantId,
    id,
  ]);
  return (rows[0] as { id: string; url: string } | undefined) ?? null;
}

export async function findImageByUrl(tenantId: string, url: string) {
  const { rows } = await pool.query("SELECT id, url FROM media_assets WHERE tenant_id = $1 AND url = $2", [
    tenantId,
    url,
  ]);
  return (rows[0] as { id: string; url: string } | undefined) ?? null;
}

/** Records a finished upload after checking that Cloudinary really signed it. */
export async function addImage(tenantId: string, result: UploadResult, name: string): Promise<MediaAsset> {
  if (!isGenuineUpload(tenantId, result) || !/^[a-z0-9]+$/.test(result.format)) {
    throw new MediaError("That upload could not be verified.");
  }
  const { rows } = await pool.query(
    `INSERT INTO media_assets (tenant_id, public_id, url, name, format, width, height, bytes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (public_id) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, url, name, width, height, bytes`,
    [
      tenantId,
      result.public_id,
      deliveryUrl(result),
      name.trim().slice(0, 120) || "Image",
      result.format,
      result.width,
      result.height,
      result.bytes,
    ]
  );
  return { ...rows[0], uses: 0 };
}

/**
 * Moves a data: URL into the library. Returns null (the caller keeps the original) when it is not
 * a data: URL, Cloudinary is not set up, or the upload fails.
 */
export async function importDataUrl(tenantId: string, value: string, name: string) {
  if (!value.startsWith("data:image/") || !getCloudinaryConfig()) return null;
  try {
    return await addImage(tenantId, await uploadFromServer(tenantId, value), name);
  } catch (error) {
    console.warn("[media] Could not move an image to Cloudinary:", (error as Error).message);
    return null;
  }
}

export async function removeImage(tenantId: string, id: string) {
  if (!UUID_PATTERN.test(id)) throw new MediaError("Image not found.");
  const { rows } = await pool.query(
    `SELECT m.public_id, ${USES} AS uses FROM media_assets m WHERE m.tenant_id = $1 AND m.id = $2`,
    [tenantId, id]
  );
  if (!rows[0]) throw new MediaError("Image not found.");
  if (rows[0].uses > 0) {
    throw new MediaError("This image is in use. Choose another picture for those dishes first.");
  }

  // Dishes already removed from the menu may still point at it.
  await pool.query("UPDATE products SET image_id = NULL WHERE tenant_id = $1 AND image_id = $2", [tenantId, id]);
  await pool.query("DELETE FROM media_assets WHERE tenant_id = $1 AND id = $2", [tenantId, id]);
  await deleteImageFiles([rows[0].public_id]);
}

export async function listImageFiles(tenantId: string): Promise<string[]> {
  const { rows } = await pool.query("SELECT public_id FROM media_assets WHERE tenant_id = $1", [tenantId]);
  return rows.map((row) => row.public_id);
}

/** Best effort: a file left behind costs a little storage but breaks nothing. */
export async function deleteImageFiles(publicIds: string[]) {
  if (!getCloudinaryConfig()) return;
  const results = await Promise.allSettled(publicIds.map(destroyImage));
  for (const result of results) {
    if (result.status === "rejected") console.warn("[media] Could not delete a file:", result.reason?.message);
  }
}

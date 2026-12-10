/**
 * Server-only calls to Cloudinary. The API secret stays here: the browser only ever receives a
 * signature that allows one specific upload.
 */
import { createHash, randomUUID } from "node:crypto";
import type { UploadResult, UploadTicket } from "./types";

/** Applied before storing, so no stored file is ever larger than this (camera metadata is dropped). */
const INCOMING_TRANSFORMATION = "c_limit,w_2000,h_2000,q_auto:good";
const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif,heic";

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret, folder: process.env.CLOUDINARY_FOLDER?.trim() || "plato" };
}

type Config = NonNullable<ReturnType<typeof getCloudinaryConfig>>;

function requireConfig(): Config {
  const config = getCloudinaryConfig();
  if (!config) throw new Error("Cloudinary is not configured.");
  return config;
}

/** Cloudinary's request signature: SHA-1 of the sorted parameters followed by the secret. */
export function sign(params: Record<string, string>, secret: string) {
  const query = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(query + secret).digest("hex");
}

const endpoint = (config: Config, action: "upload" | "destroy") =>
  `https://api.cloudinary.com/v1_1/${config.cloudName}/image/${action}`;

/** Every store's files sit under its own folder. */
export const storeFolder = (tenantId: string) => `${requireConfig().folder}/${tenantId}/`;

export function createUploadTicket(tenantId: string): UploadTicket {
  const config = requireConfig();
  const params = {
    allowed_formats: ALLOWED_FORMATS,
    public_id: storeFolder(tenantId) + randomUUID(),
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: INCOMING_TRANSFORMATION,
  };
  return {
    endpoint: endpoint(config, "upload"),
    fields: { ...params, api_key: config.apiKey, signature: sign(params, config.apiSecret) },
  };
}

/** True when the reply really came from our Cloudinary account and is for this store. */
export function isGenuineUpload(tenantId: string, result: UploadResult) {
  const { apiSecret } = requireConfig();
  const expected = sign({ public_id: result.public_id, version: String(result.version) }, apiSecret);
  return result.signature === expected && result.public_id.startsWith(storeFolder(tenantId));
}

export function deliveryUrl(result: Pick<UploadResult, "public_id" | "version" | "format">) {
  const { cloudName } = requireConfig();
  return `https://res.cloudinary.com/${cloudName}/image/upload/v${result.version}/${result.public_id}.${result.format}`;
}

async function post(url: string, config: Config, params: Record<string, string>, file?: string) {
  const body = new FormData();
  for (const [key, value] of Object.entries(params)) body.append(key, value);
  body.append("api_key", config.apiKey);
  body.append("signature", sign(params, config.apiSecret));
  if (file) body.append("file", file);

  const response = await fetch(url, { method: "POST", body, signal: AbortSignal.timeout(30_000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message ?? `Cloudinary answered ${response.status}.`);
  return data;
}

/** Upload from the server, for images that reach us as data: URLs. */
export function uploadFromServer(tenantId: string, dataUrl: string): Promise<UploadResult> {
  const config = requireConfig();
  const { fields } = createUploadTicket(tenantId);
  const params = {
    allowed_formats: fields.allowed_formats,
    public_id: fields.public_id,
    timestamp: fields.timestamp,
    transformation: fields.transformation,
  };
  return post(endpoint(config, "upload"), config, params, dataUrl);
}

/** Removes the file and clears it from the CDN caches. */
export async function destroyImage(publicId: string) {
  const config = requireConfig();
  await post(endpoint(config, "destroy"), config, {
    invalidate: "true",
    public_id: publicId,
    timestamp: String(Math.floor(Date.now() / 1000)),
  });
}

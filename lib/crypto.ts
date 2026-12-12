import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Keeps saved logins (mail passwords, Google refresh tokens) unreadable inside the database.
 * AES-256-GCM, with the key taken from INTEGRATIONS_SECRET (any long random text).
 * Only outside production does it fall back to a key made from DATABASE_URL, so local work needs no setup.
 */
function key() {
  const secret = process.env.INTEGRATIONS_SECRET?.trim() || (process.env.NODE_ENV !== "production" ? process.env.DATABASE_URL : "");
  if (!secret) throw new Error("INTEGRATIONS_SECRET is not set, so logins cannot be stored safely.");
  return createHash("sha256").update(secret).digest();
}

export const canStoreSecrets = () => Boolean(process.env.INTEGRATIONS_SECRET?.trim() || (process.env.NODE_ENV !== "production" && process.env.DATABASE_URL));

export function encryptJson(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString("base64")).join(".");
}

export function decryptJson<T>(payload: string): T {
  const [iv, tag, data] = payload.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")) as T;
}

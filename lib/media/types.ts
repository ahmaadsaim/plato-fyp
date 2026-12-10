/** Client-safe shapes for the image library. */
export interface MediaAsset {
  id: string;
  url: string;
  name: string;
  width: number;
  height: number;
  bytes: number;
  /** How many dishes (plus the store logo) show this image. */
  uses: number;
}

/** Everything the browser needs to send one file straight to Cloudinary. */
export interface UploadTicket {
  endpoint: string;
  fields: Record<string, string>;
}

/** The part of Cloudinary's upload reply that we keep. */
export interface UploadResult {
  public_id: string;
  version: number;
  signature: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
}

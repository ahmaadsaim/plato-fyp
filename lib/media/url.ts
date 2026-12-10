/**
 * Delivery options are added to the address when an image is shown, so one stored file serves
 * every size. f_auto picks AVIF or WebP per browser, q_auto picks the compression level and
 * c_limit never enlarges.
 */
const UPLOAD_SEGMENT = "/image/upload/";

export const isCloudinaryUrl = (url: string) =>
  url.startsWith("https://res.cloudinary.com/") && url.includes(UPLOAD_SEGMENT);

/** `width` is in real pixels. Addresses that are not from Cloudinary are returned unchanged. */
export function imageUrl(url: string, width: number) {
  if (!isCloudinaryUrl(url)) return url;
  return url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}f_auto,q_auto,c_limit,w_${width}/`);
}

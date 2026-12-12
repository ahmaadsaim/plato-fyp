/**
 * Which store the owner is working on, kept in a cookie so the dashboard opens on it again after a
 * refresh. Only a preference: the server picks from the signed-in owner's own stores.
 */
export const SELECTED_STORE_COOKIE = "plato_store";

export function rememberStore(slug: string) {
  document.cookie = `${SELECTED_STORE_COOKIE}=${encodeURIComponent(slug)}; path=/; max-age=31536000; samesite=lax`;
}

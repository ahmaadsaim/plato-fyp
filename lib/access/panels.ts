/**
 * The dashboard panels a role can open. The ids are the dashboard's own tab names, so the sidebar,
 * the server checks and the roles in the database all use the same words.
 * "Staff & Roles" is not here on purpose: only the store's owner can open it.
 */
export const PANELS = [
  { id: "home", label: "Home", text: "Start page and the assistant" },
  { id: "restaurant-menu", label: "Products", text: "Dishes, prices and categories" },
  { id: "orders", label: "Orders", text: "Every order, with customer details" },
  { id: "sales", label: "Sales", text: "Revenue and best sellers" },
  { id: "kds", label: "Kitchen Display", text: "Open tickets for the kitchen" },
  { id: "pos", label: "Point of Sale", text: "Ring up orders at the counter" },
  { id: "restaurant-media", label: "Image Library", text: "Upload and delete pictures" },
  { id: "restaurant-theme", label: "Theme & Design", text: "How the website looks" },
  { id: "restaurant-details", label: "Store Details", text: "Name, contact, hours, delivery fee" },
  { id: "integrations", label: "Integrations", text: "Email sender and store assistant" },
  { id: "general-settings", label: "General Settings", text: "Profile and notifications" },
] as const;

export type Panel = (typeof PANELS)[number]["id"];

/** Keeps only real panels, each once, in the sidebar's order. */
export function cleanPanels(value: unknown): Panel[] {
  return Array.isArray(value) ? PANELS.map((panel) => panel.id).filter((id) => value.includes(id)) : [];
}

export const ROLE_NAME_MAX = 40;

/** What a staff member may do in one store. Owners have no entry: they can open everything. */
export interface StaffAccess {
  /** Empty when their role was deleted. */
  role: string;
  panels: Panel[];
}

import { pool } from "@/lib/db";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";
import type { Tenant } from "@/lib/tenant";
import { cleanPanels, type Panel, type StaffAccess } from "./panels";

/**
 * Who may open what in a store. Every server action, API route and page behind a dashboard panel asks
 * here on each request, so a changed or removed role counts at once.
 *   - The owner (tenants.user_id) can open everything.
 *   - Staff are matched by their account's email, which is always verified, and get their role's panels.
 * Anything only the owner may do (staff, roles, deleting the store) keeps using getTenantBySlugForUser.
 */
export interface StoreAccess {
  tenant: Tenant;
  isOwner: boolean;
  can: (panel: Panel) => boolean;
}

export const NO_ACCESS = "You don't have access to this. Ask the store's owner if you need it.";

type StaffRow = Tenant & { role_name: string | null; panels: string[] | null };

const STAFF_STORES = `
  SELECT t.id, t.user_id, t.name, t.slug, t.theme_id, t.theme_source, t.created_at, r.name AS role_name, r.panels
  FROM store_staff s
  JOIN users u ON LOWER(u.email) = s.email AND u.email_verified_at IS NOT NULL
  JOIN tenants t ON t.id = s.tenant_id AND t.user_id <> u.id
  LEFT JOIN store_roles r ON r.id = s.role_id AND r.tenant_id = s.tenant_id
  WHERE u.id = $1`;

/** Closed when in doubt: if the lookup fails, the person has no access. */
async function staffRows(sql: string, params: unknown[]): Promise<StaffRow[]> {
  try {
    return (await pool.query<StaffRow>(sql, params)).rows;
  } catch (error) {
    console.error("[access] staff lookup failed:", (error as Error).message);
    return [];
  }
}

function splitRow({ role_name, panels, ...tenant }: StaffRow): { tenant: Tenant; access: StaffAccess } {
  return { tenant, access: { role: role_name ?? "", panels: cleanPanels(panels) } };
}

/** The signed-in person's access to one store, or null when they have nothing to do with it. */
export async function getStoreAccess(slug: string, userId: string): Promise<StoreAccess | null> {
  if (typeof slug !== "string" || !slug) return null;
  const owned = await getTenantBySlugForUser(slug, userId);
  if (owned) return { tenant: owned, isOwner: true, can: () => true };
  const [row] = await staffRows(`${STAFF_STORES} AND t.slug = $2`, [userId, slug.toLowerCase()]);
  if (!row) return null;
  const { tenant, access } = splitRow(row);
  return { tenant, isOwner: false, can: (panel) => access.panels.includes(panel) };
}

/** The store, if the person owns it or their role opens at least one of these panels. */
export async function getStoreForPanel(slug: string, userId: string, ...panels: Panel[]): Promise<Tenant | null> {
  const access = await getStoreAccess(slug, userId);
  return access && panels.some(access.can) ? access.tenant : null;
}

/** Every store the person works in as staff, with what they can open there. */
export async function getStaffStores(userId: string) {
  return (await staffRows(`${STAFF_STORES} ORDER BY t.created_at DESC`, [userId])).map(splitRow);
}

/**
 * For things that belong to the person and not to one store (making themes, the assistant before there
 * is a store). Owners and new accounts can use them; staff with no store of their own only when a role
 * opens the panel somewhere.
 */
export async function canUsePanelAnywhere(userId: string, panel: Panel): Promise<boolean> {
  const { rows: owned } = await pool.query("SELECT 1 FROM tenants WHERE user_id = $1 LIMIT 1", [userId]);
  if (owned.length) return true;
  const { rows: staffIn } = await pool.query<StaffRow>(STAFF_STORES, [userId]);
  return staffIn.length === 0 || staffIn.some((row) => cleanPanels(row.panels).includes(panel));
}

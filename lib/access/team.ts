import { pool } from "@/lib/db";
import { cleanPanels, ROLE_NAME_MAX, type Panel } from "./panels";

/** A store's roles and staff, as its owner manages them. Callers check that the person is the owner. */

export class TeamError extends Error {}

export interface Role {
  id: string;
  name: string;
  panels: Panel[];
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  /** Null when their role was deleted: they can open nothing until they get another one. */
  roleId: string | null;
  /** Whether an account with this email exists yet. */
  joined: boolean;
}

export interface Team {
  roles: Role[];
  staff: StaffMember[];
}

const MAX_ROLES = 30;
const MAX_STAFF = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const words = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

function assertId(id: unknown, message: string): asserts id is string {
  if (typeof id !== "string" || !UUID.test(id)) throw new TeamError(message);
}

const isDuplicate = (error: unknown) => (error as { code?: string }).code === "23505";

export async function getTeam(tenantId: string): Promise<Team> {
  const [roles, staff] = await Promise.all([
    pool.query<{ id: string; name: string; panels: string[] }>("SELECT id, name, panels FROM store_roles WHERE tenant_id = $1 ORDER BY lower(name)", [tenantId]),
    pool.query<StaffMember>(
      `SELECT s.id, s.name, s.email, s.role_id AS "roleId",
              EXISTS (SELECT 1 FROM users u WHERE LOWER(u.email) = s.email AND u.email_verified_at IS NOT NULL) AS joined
       FROM store_staff s WHERE s.tenant_id = $1 ORDER BY lower(s.name), s.email`,
      [tenantId]
    ),
  ]);
  return { roles: roles.rows.map((role) => ({ ...role, panels: cleanPanels(role.panels) })), staff: staff.rows };
}

/** Adds a role, or changes the one with this id. */
export async function saveRole(tenantId: string, input: { id?: string; name: string; panels: Panel[] }) {
  const name = words(input.name);
  const panels = cleanPanels(input.panels);
  if (!name || name.length > ROLE_NAME_MAX) throw new TeamError(`Give the role a name of up to ${ROLE_NAME_MAX} letters.`);
  if (panels.length === 0) throw new TeamError("Choose at least one panel this role can open.");
  try {
    if (input.id) {
      assertId(input.id, "That role no longer exists.");
      const saved = await pool.query("UPDATE store_roles SET name = $3, panels = $4 WHERE tenant_id = $1 AND id = $2", [tenantId, input.id, name, panels]);
      if (!saved.rowCount) throw new TeamError("That role no longer exists.");
      return;
    }
    const added = await pool.query(
      "INSERT INTO store_roles (tenant_id, name, panels) SELECT $1, $2, $3 WHERE (SELECT COUNT(*) FROM store_roles WHERE tenant_id = $1) < $4",
      [tenantId, name, panels, MAX_ROLES]
    );
    if (!added.rowCount) throw new TeamError(`A store can have up to ${MAX_ROLES} roles.`);
  } catch (error) {
    if (isDuplicate(error)) throw new TeamError("You already have a role with that name.");
    throw error;
  }
}

/** Deletes a role. Staff who had it stay on the list without a role, so they can open nothing. */
export async function deleteRole(tenantId: string, roleId: string) {
  assertId(roleId, "That role no longer exists.");
  // One statement, so nobody is ever left pointing at a role that is gone.
  await pool.query(
    `WITH freed AS (UPDATE store_staff SET role_id = NULL WHERE tenant_id = $1 AND role_id = $2)
     DELETE FROM store_roles WHERE tenant_id = $1 AND id = $2`,
    [tenantId, roleId]
  );
}

async function assertRole(tenantId: string, roleId: unknown) {
  assertId(roleId, "Choose a role.");
  const role = await pool.query("SELECT 1 FROM store_roles WHERE tenant_id = $1 AND id = $2", [tenantId, roleId]);
  if (!role.rowCount) throw new TeamError("That role no longer exists. Choose another.");
}

export async function addStaff(tenantId: string, ownerEmail: string, input: { name: string; email: string; roleId: string }) {
  const name = words(input.name);
  const email = words(input.email).toLowerCase();
  if (name.length < 2 || name.length > 80) throw new TeamError("Enter a name of 2 to 80 letters.");
  if (!EMAIL.test(email) || email.length > 200) throw new TeamError("Enter a valid email address.");
  if (email === ownerEmail.toLowerCase()) throw new TeamError("That is your own email. As the owner you can already open everything.");
  await assertRole(tenantId, input.roleId);
  try {
    const added = await pool.query(
      "INSERT INTO store_staff (tenant_id, name, email, role_id) SELECT $1, $2, $3, $4 WHERE (SELECT COUNT(*) FROM store_staff WHERE tenant_id = $1) < $5",
      [tenantId, name, email, input.roleId, MAX_STAFF]
    );
    if (!added.rowCount) throw new TeamError(`A store can have up to ${MAX_STAFF} staff.`);
  } catch (error) {
    if (isDuplicate(error)) throw new TeamError("Someone with that email is already on your staff.");
    throw error;
  }
}

export async function setStaffRole(tenantId: string, staffId: string, roleId: string) {
  assertId(staffId, "That person is no longer on your staff.");
  await assertRole(tenantId, roleId);
  const changed = await pool.query("UPDATE store_staff SET role_id = $3 WHERE tenant_id = $1 AND id = $2", [tenantId, staffId, roleId]);
  if (!changed.rowCount) throw new TeamError("That person is no longer on your staff.");
}

export async function removeStaff(tenantId: string, staffId: string) {
  assertId(staffId, "That person is no longer on your staff.");
  await pool.query("DELETE FROM store_staff WHERE tenant_id = $1 AND id = $2", [tenantId, staffId]);
}

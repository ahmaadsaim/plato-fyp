"use server";

import { requireUser, type User } from "@/lib/auth";
import type { Panel } from "@/lib/access/panels";
import { NO_ACCESS } from "@/lib/access/store";
import { addStaff, deleteRole, getTeam, removeStaff, saveRole, setStaffRole, TeamError, type Team } from "@/lib/access/team";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";

type TeamResult = { success: true; team: Team } | { success: false; error: string };

/**
 * Runs a change and answers with the store's roles and staff as they are afterwards.
 * Only for the store's owner: no role can reach this, so staff can never change their own access.
 */
async function asOwner(slug: string, change?: (tenantId: string, owner: User) => Promise<void>): Promise<TeamResult> {
  const user = await requireUser();
  try {
    const tenant = await getTenantBySlugForUser(String(slug), user.id);
    if (!tenant) return { success: false, error: NO_ACCESS };
    await change?.(tenant.id, user);
    return { success: true, team: await getTeam(tenant.id) };
  } catch (error) {
    if (error instanceof TeamError) return { success: false, error: error.message };
    console.error("[staff]", error);
    return { success: false, error: "That did not work. Please try again." };
  }
}

export async function getTeamAction(slug: string) {
  return asOwner(slug);
}

export async function saveRoleAction(slug: string, input: { id?: string; name: string; panels: Panel[] }) {
  return asOwner(slug, (tenantId) => saveRole(tenantId, input));
}

export async function deleteRoleAction(slug: string, roleId: string) {
  return asOwner(slug, (tenantId) => deleteRole(tenantId, roleId));
}

/** The person gets in by signing up or logging in with this email, which has to be verified first. */
export async function addStaffAction(slug: string, input: { name: string; email: string; roleId: string }) {
  return asOwner(slug, (tenantId, owner) => addStaff(tenantId, owner.email, input));
}

export async function setStaffRoleAction(slug: string, staffId: string, roleId: string) {
  return asOwner(slug, (tenantId) => setStaffRole(tenantId, staffId, roleId));
}

export async function removeStaffAction(slug: string, staffId: string) {
  return asOwner(slug, (tenantId) => removeStaff(tenantId, staffId));
}

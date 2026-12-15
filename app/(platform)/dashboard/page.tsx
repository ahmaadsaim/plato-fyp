import React from "react";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Tenant } from "@/lib/tenant";
import { DashboardView } from "@/components/platform/dashboard/DashboardView";
import { getPlatformDomain } from "@/lib/platform";
import { getAvailableThemes } from "@/lib/theme/repository";
import { SELECTED_STORE_COOKIE } from "@/lib/selected-store";
import { getStaffStores } from "@/lib/access/store";
import type { StaffAccess } from "@/lib/access/panels";

export default async function DashboardPage(props: { searchParams?: Promise<{ mail?: string }> }) {
  const { mail } = props.searchParams ? await props.searchParams : {};
  const user = await requireUser();
  const lastStore = (await cookies()).get(SELECTED_STORE_COOKIE)?.value;

  let tenants: Tenant[] = [];
  try {
    tenants = await query<Tenant>(
      "SELECT id, user_id, name, slug, theme_id, theme_source, created_at FROM tenants WHERE user_id = $1 ORDER BY created_at DESC",
      [user.id]
    );
  } catch (err) {
    console.warn("[DashboardPage] Database query skipped (offline mode):", (err as Error).message);
    tenants = [];
  }

  // Stores the person works in come after their own, with the panels their role opens there.
  const staffStores = await getStaffStores(user.id);
  const staffAccess: Record<string, StaffAccess> = Object.fromEntries(staffStores.map(({ tenant, access }) => [tenant.id, access]));
  tenants = [...tenants, ...staffStores.map(({ tenant }) => tenant)];

  // Someone designing another person's store also picks from that owner's themes.
  const themes = await getAvailableThemes(user.id);
  const owners = new Set(staffStores.filter(({ access }) => access.panels.includes("restaurant-theme")).map(({ tenant }) => tenant.user_id));
  for (const owner of owners) {
    for (const theme of await getAvailableThemes(owner)) {
      if (!themes.some((known) => known.id === theme.id)) themes.push({ ...theme, mine: false });
    }
  }

  return (
    <DashboardView
      user={user}
      initialTenants={tenants}
      staffAccess={staffAccess}
      initialStoreSlug={lastStore}
      themes={themes}
      platformDomain={getPlatformDomain()}
      platformProtocol={process.env.NODE_ENV === "production" ? "https" : "http"}
      mailResult={mail}
    />
  );
}

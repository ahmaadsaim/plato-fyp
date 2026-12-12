import React from "react";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Tenant } from "@/lib/tenant";
import { DashboardView } from "@/components/platform/dashboard/DashboardView";
import { getPlatformDomain } from "@/lib/platform";
import { getAvailableThemes } from "@/lib/theme/repository";
import { SELECTED_STORE_COOKIE } from "@/lib/selected-store";

export default async function DashboardPage(props: { searchParams?: Promise<{ mail?: string }> }) {
  const { mail } = props.searchParams ? await props.searchParams : {};
  const user = await requireUser();
  const themes = await getAvailableThemes(user.id);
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

  return (
    <DashboardView
      user={user}
      initialTenants={tenants}
      initialStoreSlug={lastStore}
      themes={themes}
      platformDomain={getPlatformDomain()}
      platformProtocol={process.env.NODE_ENV === "production" ? "https" : "http"}
      mailResult={mail}
    />
  );
}

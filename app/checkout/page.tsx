import React from "react";
import { resolveTenant } from "@/lib/tenant";
import { getStoreConfigForTenant } from "@/lib/store-config";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import CheckoutClient from "@/components/tenant/CheckoutClient";

export const dynamic = "force-dynamic";

interface CheckoutPageProps {
  searchParams?: Promise<{ tenant?: string }>;
}

export default async function CheckoutPage(props: CheckoutPageProps) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  let tenant = await resolveTenant();

  if (!tenant && searchParams?.tenant) {
    tenant = await resolveTenant(searchParams.tenant);
  }

  // Same data as the storefront, so currency, delivery fee and contact details match.
  const config = tenant
    ? (await getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id)).storeConfig
    : await getStoreConfigForTenant("holy-buns", "Holy Buns");

  return <CheckoutClient initialConfig={config} />;
}

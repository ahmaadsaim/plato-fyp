import React from "react";
import { resolveTenant } from "@/lib/tenant";
import { getStoreConfigForTenant } from "@/lib/store-config";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import CheckoutClient from "@/components/tenant/CheckoutClient";
import { Storefront } from "@/storefront/Storefront";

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

  if (tenant) {
    // The store's own theme draws the checkout, with the same data as the storefront.
    const data = await getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id);
    return <Storefront data={data} page="checkout" />;
  }

  return <CheckoutClient initialConfig={await getStoreConfigForTenant("holy-buns", "Holy Buns")} />;
}

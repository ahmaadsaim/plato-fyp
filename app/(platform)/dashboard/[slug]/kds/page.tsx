import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getStoreForPanel } from "@/lib/access/store";
import { loadStoreBrand } from "@/lib/orders/posMenu";
import { StationScreen } from "@/components/platform/orders/StationScreen";

export const metadata: Metadata = { title: "Kitchen Display" };

/** The kitchen display on its own page, for a screen in the kitchen. Styled like the store's website. */
export default async function KdsPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const user = await requireUser();
  const tenant = await getStoreForPanel(slug, user.id, "kds");
  if (!tenant) notFound();
  return <StationScreen kind="kds" slug={tenant.slug} brand={await loadStoreBrand(tenant)} />;
}

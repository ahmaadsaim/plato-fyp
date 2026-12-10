import { notFound } from "next/navigation";
import { resolveTenant } from "@/lib/tenant";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import { getTrackedOrder } from "@/lib/orders/track";
import { Storefront } from "@/storefront/Storefront";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your order", robots: { index: false, follow: false } };

/** The customer's live order page. The long address is the only way in, so it is never listed or indexed. */
export default async function OrderPage(props: { params: Promise<{ token: string }> }) {
  const { token } = await props.params;
  const order = await getTrackedOrder(token);
  if (!order) notFound();

  const tenant = await resolveTenant(order.store.slug);
  if (!tenant) notFound();

  const data = await getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id);
  return <Storefront data={data} page="track" track={order} />;
}

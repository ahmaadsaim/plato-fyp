import { notFound } from "next/navigation";
import { getPublicAssistant } from "@/lib/store/assistant";
import { resolveTenant } from "@/lib/tenant";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import { Storefront } from "@/storefront/Storefront";

export const dynamic = "force-dynamic";

/** One dish of a store's menu, drawn by that store's theme. */
export default async function ProductPage(props: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ tenant?: string }>;
}) {
  const { id } = await props.params;
  const searchParams = props.searchParams ? await props.searchParams : {};

  let tenant = await resolveTenant();
  if (!tenant && searchParams?.tenant) tenant = await resolveTenant(searchParams.tenant);
  if (!tenant) notFound();

  const [data, assistant] = await Promise.all([
    getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id),
    getPublicAssistant(tenant.id),
  ]);
  if (!data.products.some((product) => product.id === id)) notFound();

  return <Storefront data={data} page="product" productId={id} assistant={assistant} />;
}

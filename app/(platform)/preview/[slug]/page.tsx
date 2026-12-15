import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getStoreForPanel } from "@/lib/access/store";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import { StorefrontPreview } from "@/components/platform/preview/StorefrontPreview";

export const dynamic = "force-dynamic";

/** The owner's real website, framed by the theme editor so unsaved changes can be shown in it. */
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const user = await requireUser();
  const tenant = await getStoreForPanel(slug, user.id, "restaurant-theme");
  if (!tenant) notFound();

  const data = await getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id);
  // Product and checkout pages show the first dish and two sample dishes in the basket.
  const showing = page === "product" || page === "checkout" ? page : "home";
  return <StorefrontPreview initialData={data} page={showing} productId={data.products[0]?.id} />;
}

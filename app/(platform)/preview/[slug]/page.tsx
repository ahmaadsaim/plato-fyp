import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";
import { getStorefrontData } from "@/storefront/data/storefrontData";
import { StorefrontPreview } from "@/components/platform/preview/StorefrontPreview";

export const dynamic = "force-dynamic";

/** The owner's real website, framed by the theme editor so unsaved changes can be shown in it. */
export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const tenant = await getTenantBySlugForUser(slug, user.id);
  if (!tenant) notFound();

  const data = await getStorefrontData(tenant.id, tenant.slug, tenant.name, tenant.theme_id);
  return <StorefrontPreview initialData={data} />;
}

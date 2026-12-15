import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";
import { loadPosMenu } from "@/lib/orders/posMenu";
import { StationScreen } from "@/components/platform/orders/StationScreen";

export const metadata: Metadata = { title: "Point of Sale" };

/** The till on its own page, for a counter tablet or a second screen. Styled like the store's website. */
export default async function PosPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const user = await requireUser();
  const tenant = await getTenantBySlugForUser(slug, user.id);
  if (!tenant) notFound();
  return <StationScreen kind="pos" slug={tenant.slug} menu={await loadPosMenu(tenant)} />;
}

import { getCurrentUser } from "@/lib/auth";
import { getStoreForPanel } from "@/lib/access/store";
import { addMenuItems, menuSchema } from "@/lib/ai/menuImport";

/** Saves the dishes confirmed on the assistant's menu card, for people who can edit the store's products. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { storeSlug?: string; items?: unknown } | null;
  const tenant = body?.storeSlug ? await getStoreForPanel(body.storeSlug, user.id, "restaurant-menu") : null;
  if (!tenant) return Response.json({ error: "Store not found" }, { status: 404 });
  const parsed = menuSchema.safeParse({ items: body?.items });
  if (!parsed.success || parsed.data.items.length === 0) return Response.json({ error: "Nothing to add" }, { status: 400 });
  const result = await addMenuItems(tenant.id, parsed.data.items);
  return Response.json(result);
}

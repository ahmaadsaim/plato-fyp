import React from "react";
import { requireUser } from "@/lib/auth";
import { CreateRestaurantView } from "@/components/platform/dashboard/CreateRestaurantView";
import { getAvailableThemes } from "@/lib/theme/repository";

export default async function CreateRestaurantPage() {
  const user = await requireUser();
  return <CreateRestaurantView themes={await getAvailableThemes(user.id)} />;
}

"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createUploadTicket, getCloudinaryConfig } from "@/lib/media/cloudinary";
import { addImage, listImages, MediaError, removeImage } from "@/lib/media/repository";
import type { UploadResult } from "@/lib/media/types";
import { getStoreForPanel, NO_ACCESS } from "@/lib/access/store";
import type { Panel } from "@/lib/access/panels";

/** The panels with a picture picker: their users can see the library and add to it, but not delete. */
const PICKERS: Panel[] = ["restaurant-media", "restaurant-menu", "restaurant-details", "restaurant-theme"];

/** Every action here works only on a store the signed-in user owns, or whose panels their role opens. */
async function requireStore(slug: string, panels: Panel[] = PICKERS) {
  const user = await requireUser();
  const tenant = await getStoreForPanel(slug, user.id, ...panels);
  if (!tenant) throw new MediaError(NO_ACCESS);
  return tenant;
}

function failure(error: unknown, fallback: string) {
  if (error instanceof MediaError) return { success: false as const, error: error.message };
  console.error("[media]", error);
  return { success: false as const, error: fallback };
}

export async function getImageLibraryAction(slug: string) {
  try {
    const tenant = await requireStore(slug);
    return { success: true as const, configured: !!getCloudinaryConfig(), images: await listImages(tenant.id) };
  } catch (error) {
    return failure(error, "Could not load the image library.");
  }
}

export async function createUploadTicketAction(slug: string) {
  try {
    const tenant = await requireStore(slug);
    return { success: true as const, ticket: createUploadTicket(tenant.id) };
  } catch (error) {
    return failure(error, "Could not start the upload.");
  }
}

export async function saveUploadAction(slug: string, result: UploadResult, name: string) {
  try {
    const tenant = await requireStore(slug);
    return { success: true as const, image: await addImage(tenant.id, result, name) };
  } catch (error) {
    return failure(error, "The picture uploaded but could not be saved to your library.");
  }
}

export async function deleteImageAction(slug: string, id: string) {
  try {
    const tenant = await requireStore(slug, ["restaurant-media"]);
    await removeImage(tenant.id, id);
    revalidatePath("/", "layout");
    return { success: true as const };
  } catch (error) {
    return failure(error, "Could not delete the image.");
  }
}

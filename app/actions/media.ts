"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createUploadTicket, getCloudinaryConfig } from "@/lib/media/cloudinary";
import { addImage, listImages, MediaError, removeImage } from "@/lib/media/repository";
import type { UploadResult } from "@/lib/media/types";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";

/** Every action here works only on a store owned by the signed-in user. */
async function requireStore(slug: string) {
  const user = await requireUser();
  const tenant = await getTenantBySlugForUser(slug, user.id);
  if (!tenant) throw new MediaError("Store not found.");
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
    const tenant = await requireStore(slug);
    await removeImage(tenant.id, id);
    revalidatePath("/", "layout");
    return { success: true as const };
  } catch (error) {
    return failure(error, "Could not delete the image.");
  }
}

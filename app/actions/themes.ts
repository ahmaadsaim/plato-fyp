"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { canUsePanelAnywhere, NO_ACCESS } from "@/lib/access/store";
import {
  createThemeFromReference,
  CustomThemeError,
  discardDraft,
  publishTheme,
  setVisibility,
} from "@/lib/theme/custom";
import { getThemeLibrary, getThemeSummary } from "@/lib/theme/repository";

function failure(error: unknown, fallback: string) {
  if (error instanceof CustomThemeError) return { success: false as const, error: error.message };
  console.error("[themes]", error);
  return { success: false as const, error: fallback };
}

/** The signed-in person, unless they are staff whose roles do not open Theme & Design. */
async function requireDesigner() {
  const user = await requireUser();
  if (!(await canUsePanelAnywhere(user.id, "restaurant-theme"))) throw new CustomThemeError(NO_ACCESS);
  return user;
}

/** Reads a reference picture with the AI and returns a private draft theme with its quality checks. */
export async function generateThemeAction(image: string, note: string) {
  try {
    const user = await requireDesigner();
    const made = await createThemeFromReference(user, image, note);
    const theme = await getThemeSummary(made.themeId, user.id);
    if (!theme) return { success: false as const, error: "The theme was made but could not be loaded." };
    return { success: true as const, ...made, theme };
  } catch (error) {
    return failure(error, "The theme could not be made. Please try again.");
  }
}

/** Names the draft and chooses who can see it. */
export async function publishThemeAction(
  themeId: string,
  input: { name: string; description: string; visibility: "public" | "private" }
) {
  try {
    const user = await requireDesigner();
    await publishTheme(user.id, themeId, input);
    revalidatePath("/dashboard");
    const theme = await getThemeSummary(themeId, user.id);
    return theme ? { success: true as const, theme } : { success: false as const, error: "The theme could not be loaded." };
  } catch (error) {
    return failure(error, "The theme could not be saved.");
  }
}

export async function discardThemeAction(themeId: string) {
  try {
    const user = await requireDesigner();
    await discardDraft(user.id, themeId);
    return { success: true as const };
  } catch (error) {
    return failure(error, "The draft could not be removed.");
  }
}

export async function setThemeVisibilityAction(themeId: string, visibility: "public" | "private") {
  try {
    const user = await requireDesigner();
    await setVisibility(user.id, themeId, visibility);
    revalidatePath("/dashboard");
    return { success: true as const, theme: await getThemeSummary(themeId, user.id) };
  } catch (error) {
    return failure(error, "The change could not be saved.");
  }
}

/** Every public theme, most used first. */
export async function getThemeLibraryAction(search: string) {
  try {
    const user = await requireDesigner();
    return { success: true as const, themes: await getThemeLibrary(user.id, search.slice(0, 60)) };
  } catch (error) {
    return failure(error, "The theme library could not be loaded.");
  }
}

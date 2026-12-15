"use server";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { requireUser } from "@/lib/auth";
import { getStoreForPanel, NO_ACCESS } from "@/lib/access/store";
import { canStoreSecrets } from "@/lib/crypto";
import { sendMail } from "@/lib/mail";
import { getAiConfig } from "@/lib/ai/openai";
import { getAssistantSettings, saveAssistantInstructions, saveAssistantProfile } from "@/lib/store/assistant";
import type { AssistantProfile, AssistantSettings } from "@/lib/store/assistantSettings";
import { readInstructionsFile } from "@/lib/store/instructionsFile";
import { StoreValidationError } from "@/lib/store/repository";
import { getMailConnection, removeMailConnection, saveMailConnection, verifySmtp, type MailConnection } from "@/lib/integrations/mail";

/** The store, for its owner and for staff whose role opens Integrations. */
async function allowedStore(slug: string) {
  const user = await requireUser();
  const tenant = await getStoreForPanel(slug, user.id, "integrations");
  return tenant ? { user, tenant } : null;
}

export interface MailStatus {
  connection: MailConnection | null;
  /** Whether "Continue with Google" is set up on this platform. */
  googleReady: boolean;
  /** Whether logins can be stored safely. */
  canStore: boolean;
}

export async function getMailStatusAction(slug: string): Promise<{ success: true; status: MailStatus } | { success: false; error: string }> {
  const own = await allowedStore(slug);
  if (!own) return { success: false, error: NO_ACCESS };
  return {
    success: true,
    status: {
      connection: await getMailConnection(own.tenant.id),
      googleReady: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.APP_URL),
      canStore: canStoreSecrets(),
    },
  };
}

/** Stops a store owner from aiming our server at machines inside our own network. */
async function isPublicHost(host: string) {
  if (process.env.NODE_ENV !== "production") return true;
  try {
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return addresses.every(({ address }) => !/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.|::1$|fc|fd|fe80)/i.test(address));
  } catch {
    return false;
  }
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Connects any address through its SMTP login (Outlook, Zoho, Yahoo, a company domain, ...). Checked before saving. */
export async function connectSmtpAction(slug: string, input: { email: string; host: string; port: number; user: string; password: string; consent: boolean }) {
  try {
    const own = await allowedStore(slug);
    if (!own) return { success: false as const, error: NO_ACCESS };
    if (!input.consent) return { success: false as const, error: "Please tick the box to allow us to send order emails for your store." };
    if (!canStoreSecrets()) return { success: false as const, error: "Saving logins is not set up on this server (INTEGRATIONS_SECRET)." };

    const email = input.email.trim().toLowerCase();
    const host = input.host.trim();
    const port = Math.floor(Number(input.port));
    if (!emailPattern.test(email)) return { success: false as const, error: "Enter a valid email address." };
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) || !(port > 0 && port < 65536)) return { success: false as const, error: "Enter the mail server and its port." };
    if (!(await isPublicHost(host))) return { success: false as const, error: "That mail server address is not allowed." };
    if (!input.password) return { success: false as const, error: "Enter the password (use an app password if your provider asks for one)." };

    const secret = { provider: "smtp" as const, host, port, user: (input.user || email).trim(), pass: input.password };
    try {
      await verifySmtp(secret);
    } catch (error) {
      return { success: false as const, error: `The mail server did not accept this login: ${(error as Error).message}` };
    }
    await saveMailConnection(own.tenant.id, email, secret);
    return { success: true as const };
  } catch (error) {
    console.error("[integrations]", error);
    return { success: false as const, error: "Could not connect this email. Please try again." };
  }
}

/** Sends a short message to the owner through the connected account, to prove it works. */
export async function sendTestMailAction(slug: string) {
  const own = await allowedStore(slug);
  if (!own) return { success: false as const, error: NO_ACCESS };
  const connection = await getMailConnection(own.tenant.id);
  if (!connection) return { success: false as const, error: "Connect an email first." };
  const text = `This is a test from ${own.tenant.name}. Your customers' order emails will now come from ${connection.fromEmail}.`;
  const sent = await sendMail(
    { to: own.user.email, subject: `Test email from ${own.tenant.name}`, text, html: `<p style="font-family:Arial,sans-serif">${text}</p>` },
    { id: own.tenant.id, name: own.tenant.name }
  );
  const after = await getMailConnection(own.tenant.id);
  if (!sent || after?.lastError) return { success: false as const, error: after?.lastError ?? "The email could not be sent." };
  return { success: true as const, to: own.user.email };
}

/** The storefront assistant's settings, and whether this server has an AI to run it. */
export async function getStoreAssistantAction(slug: string) {
  try {
    const own = await allowedStore(slug);
    if (!own) return { success: false as const, error: NO_ACCESS };
    return { success: true as const, settings: await getAssistantSettings(own.tenant.id), aiReady: getAiConfig() !== null };
  } catch (error) {
    console.error("[integrations]", error);
    return { success: false as const, error: "The assistant's settings could not be loaded." };
  }
}

async function changeAssistant(slug: string, change: (tenantId: string) => Promise<AssistantSettings>) {
  try {
    const own = await allowedStore(slug);
    if (!own) return { success: false as const, error: NO_ACCESS };
    return { success: true as const, settings: await change(own.tenant.id) };
  } catch (error) {
    if (error instanceof StoreValidationError) return { success: false as const, error: error.message };
    console.error("[integrations]", error);
    return { success: false as const, error: "The assistant could not be saved. Please try again." };
  }
}

export async function saveStoreAssistantAction(slug: string, changes: Partial<AssistantProfile>) {
  return changeAssistant(slug, (tenantId) => saveAssistantProfile(tenantId, changes));
}

/** Reads the uploaded file ("file" in the form) and uses its text as the assistant's instructions. */
export async function uploadAssistantInstructionsAction(slug: string, form: FormData) {
  return changeAssistant(slug, async (tenantId) => {
    const file = form.get("file");
    if (!(file instanceof File)) throw new StoreValidationError("Choose a file to upload.");
    return saveAssistantInstructions(tenantId, await readInstructionsFile(file));
  });
}

export async function removeAssistantInstructionsAction(slug: string) {
  return changeAssistant(slug, (tenantId) => saveAssistantInstructions(tenantId, null));
}

export async function disconnectMailAction(slug: string) {
  const own = await allowedStore(slug);
  if (!own) return { success: false as const, error: NO_ACCESS };
  await removeMailConnection(own.tenant.id);
  return { success: true as const };
}

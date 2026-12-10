import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";
import { googleClient, GMAIL_SCOPE, saveMailConnection } from "@/lib/integrations/mail";

const CALLBACK_PATH = "/api/integrations/mail/google/callback";

export async function GET(request: NextRequest) {
  const appUrl = process.env.APP_URL ?? request.url;
  const done = (code: string) => {
    const response = NextResponse.redirect(new URL(`/dashboard?mail=${code}`, appUrl));
    response.cookies.delete({ name: "mail_oauth", path: CALLBACK_PATH });
    return response;
  };

  try {
    const user = await getSessionUser();
    const raw = request.cookies.get("mail_oauth")?.value;
    const state = request.nextUrl.searchParams.get("state") ?? "";
    const code = request.nextUrl.searchParams.get("code");
    if (!user || !raw || !code) return done(request.nextUrl.searchParams.get("error") === "access_denied" ? "declined" : "error");

    const saved = JSON.parse(raw) as { state: string; verifier: string; slug: string };
    const same = saved.state.length === state.length && timingSafeEqual(Buffer.from(saved.state), Buffer.from(state));
    const tenant = await getTenantBySlugForUser(saved.slug, user.id);
    if (!same || !tenant) return done("error");

    const client = googleClient(new URL(CALLBACK_PATH, appUrl).toString());
    const { tokens } = await client.getToken({ code, codeVerifier: saved.verifier });
    // Without the send permission ticked on Google's screen there is nothing we could use.
    if (!tokens.refresh_token || !tokens.id_token || !(tokens.scope ?? "").includes(GMAIL_SCOPE)) return done("declined");

    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: process.env.GOOGLE_CLIENT_ID });
    const email = ticket.getPayload()?.email;
    if (!email) return done("error");

    await saveMailConnection(tenant.id, email, { provider: "gmail", refreshToken: tokens.refresh_token });
    return done("connected");
  } catch (error) {
    console.error("[mail oauth]", (error as Error).message);
    return done("error");
  }
}

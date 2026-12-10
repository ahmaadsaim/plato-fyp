import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getTenantBySlugForUser } from "@/lib/tenant/repository";
import { canStoreSecrets } from "@/lib/crypto";
import { GMAIL_SCOPE } from "@/lib/integrations/mail";

export const CALLBACK_PATH = "/api/integrations/mail/google/callback";

/** Starts "Continue with Google" for a store: asks only for permission to SEND mail, never to read it. */
export async function GET(request: NextRequest) {
  const appUrl = process.env.APP_URL;
  const back = (code: string) => NextResponse.redirect(new URL(`/dashboard?mail=${code}`, appUrl || request.url));
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(new URL("/login", appUrl || request.url));

  const slug = request.nextUrl.searchParams.get("slug") ?? "";
  const tenant = await getTenantBySlugForUser(slug, user.id);
  if (!tenant) return back("error");
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !appUrl || !canStoreSecrets()) return back("not_configured");

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: new URL(CALLBACK_PATH, appUrl).toString(),
    response_type: "code",
    scope: `openid email ${GMAIL_SCOPE}`,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    // Offline + consent so Google hands back a long-lived token we can send with later.
    access_type: "offline",
    prompt: "consent select_account",
    login_hint: user.email,
  }).toString();

  const response = NextResponse.redirect(url);
  const options = { httpOnly: true, secure: appUrl.startsWith("https://"), sameSite: "lax" as const, maxAge: 600, path: CALLBACK_PATH };
  response.cookies.set("mail_oauth", JSON.stringify({ state, verifier, slug: tenant.slug }), options);
  return response;
}

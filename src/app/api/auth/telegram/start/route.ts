import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { createTelegramOidcRequest, telegramOidcConfigured, telegramOidcCookie,
  telegramOidcCookieOptions, telegramSiteOrigin } from "@/lib/telegramOidc";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const mode = new URL(request.url).searchParams.get("mode") === "link" ? "link" : "login";
  const partnerId = mode === "link" ? await getSessionPartnerId() : undefined;
  if (!telegramOidcConfigured() || (mode === "link" && !partnerId))
    return NextResponse.redirect(new URL("/login?error=telegram_auth_failed", telegramSiteOrigin()));
  const flow = createTelegramOidcRequest(mode, partnerId);
  const url = new URL("https://oauth.telegram.org/auth");
  url.search = new URLSearchParams({ client_id: process.env.TELEGRAM_OIDC_CLIENT_ID!.trim(),
    redirect_uri: telegramSiteOrigin() + "/api/auth/telegram/callback", response_type: "code",
    scope: "openid profile", state: flow.state, nonce: flow.nonce,
    code_challenge: flow.challenge, code_challenge_method: "S256" }).toString();
  (await cookies()).set(telegramOidcCookie, Buffer.from(JSON.stringify(flow)).toString("base64url"), telegramOidcCookieOptions);
  return NextResponse.redirect(url);
}

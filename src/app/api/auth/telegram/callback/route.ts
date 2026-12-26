import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { loginAccountSelect } from "@/lib/partnerLoginAccount";
import { completePartnerLogin } from "@/lib/completePartnerLogin";
import { sameTelegramState, telegramOidcConfigured, telegramOidcCookie, telegramOidcCookieOptions, telegramSiteOrigin, verifyTelegramIdToken } from "@/lib/telegramOidc";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const jar = await cookies(), raw = jar.get(telegramOidcCookie)?.value;
  jar.set(telegramOidcCookie, "", { ...telegramOidcCookieOptions, maxAge: 0 });
  const origin = telegramSiteOrigin();
  const fail = () => NextResponse.redirect(new URL("/login?error=telegram_auth_failed", origin));
  if (!raw || !telegramOidcConfigured()) return fail();
  try {
    const flow = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as {
      state: string; verifier: string; nonce: string; mode: string; partnerId?: string; createdAt: number };
    const query = new URL(request.url).searchParams, code = query.get("code");
    if (!code || !sameTelegramState(query.get("state"), flow.state) ||
        !Number.isFinite(flow.createdAt) || Date.now() - flow.createdAt > 600000 || flow.createdAt > Date.now() + 60000 ||
        !/^[A-Za-z0-9_-]{43}$/.test(flow.verifier) || !/^[A-Za-z0-9_-]{43}$/.test(flow.nonce)) return fail();
    const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID!.trim(), secret = process.env.TELEGRAM_OIDC_CLIENT_SECRET!.trim();
    const response = await fetch("https://oauth.telegram.org/token", { method: "POST", cache: "no-store",
      signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/x-www-form-urlencoded",
        Authorization: "Basic " + Buffer.from(clientId + ":" + secret).toString("base64") },
      body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: clientId,
        redirect_uri: origin + "/api/auth/telegram/callback", code_verifier: flow.verifier }) });
    if (!response.ok) return fail();
    const body = await response.json() as { id_token?: string };
    if (!body.id_token) return fail();
    const id = await verifyTelegramIdToken(body.id_token, clientId, flow.nonce);
    if (flow.mode === "link") {
      const owner = await getSessionPartnerId();
      if (!owner || owner !== flow.partnerId) return fail();
      const partner = await prisma.partner.findUnique({ where: { id: owner }, select: { status: true } });
      if (partner?.status !== "Active") return fail();
      await prisma.partner.update({ where: { id: owner }, data: { telegramLoginUserId: id }, select: { id: true } });
      return NextResponse.redirect(new URL("/partner/" + encodeURIComponent(owner) + "/settings/telegram-login", origin));
    }
    if (flow.mode !== "login") return fail();
    const partner = await prisma.partner.findUnique({ where: { telegramLoginUserId: id }, select: loginAccountSelect });
    if (!partner || partner.status !== "Active") return NextResponse.redirect(new URL("/login?error=telegram_not_connected", origin));
    const result = await completePartnerLogin(partner);
    return result.ok ? NextResponse.redirect(new URL(result.redirectPath, origin)) : fail();
  } catch {
    console.error("[telegram/oidc] Authorization failed.");
    return fail();
  }
}

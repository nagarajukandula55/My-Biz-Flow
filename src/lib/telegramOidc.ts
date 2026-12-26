import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

export const telegramOidcCookie = process.env.NODE_ENV === "production" ? "__Host-mbf-telegram-oidc" : "mbf-telegram-oidc";
export const telegramOidcCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, path: "/", maxAge: 600 };
export function telegramOidcConfigured() {
  return Boolean(process.env.TELEGRAM_OIDC_CLIENT_ID?.trim() && process.env.TELEGRAM_OIDC_CLIENT_SECRET?.trim());
}
export function telegramSiteOrigin() {
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.mybizflow.in");
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.hostname === "localhost" && url.protocol === "http:")))
    throw new Error("Invalid site URL.");
  return url.origin;
}
export function createTelegramOidcRequest(mode: "login" | "link", partnerId?: string) {
  const state = randomBytes(32).toString("base64url"), verifier = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  return { state, verifier, nonce, mode, partnerId, createdAt: Date.now(),
    challenge: createHash("sha256").update(verifier).digest("base64url") };
}
export function sameTelegramState(a: unknown, b: unknown) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
const jwks = createRemoteJWKSet(new URL("https://oauth.telegram.org/.well-known/jwks.json"));
export async function verifyTelegramIdToken(token: string, clientId: string, nonce: string) {
  const { payload } = await jwtVerify(token, jwks, { issuer: "https://oauth.telegram.org", audience: clientId,
    algorithms: ["RS256"], requiredClaims: ["exp", "iat", "sub", "nonce"] });
  if (!sameTelegramState(payload.nonce, nonce) ||
      !((typeof payload.id === "number" && Number.isSafeInteger(payload.id) && payload.id > 0) ||
        (typeof payload.id === "string" && /^[1-9]\d{0,15}$/.test(payload.id)))) throw new Error("Invalid Telegram identity.");
  return String(payload.id);
}

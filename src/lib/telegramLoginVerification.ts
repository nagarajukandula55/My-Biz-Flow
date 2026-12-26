import { createHash, createHmac, timingSafeEqual } from "crypto";

const MAX_AUTH_AGE_SECONDS = 5 * 60; // Five minutes

/**
 * Telegram's documented verification (https://core.telegram.org/widgets/login#checking-authorization):
 * 1. Take every field of the payload except `hash`.
 * 2. Build the "data-check-string": each remaining field as `key=value`,
 *    sorted alphabetically by key, joined with `\n`.
 * 3. Compute `secret_key = SHA256(bot_token)`.
 * 4. Compute `HMAC-SHA256(data-check-string, secret_key)` (secret_key as the
 *    HMAC key) and hex-encode it.
 * 5. The payload is genuine only if that hex digest exactly equals the
 *    payload's own `hash` field (constant-time compared, not `===`, so a
 *    timing side-channel can't help an attacker guess it byte by byte).
 * Also rejects a payload whose `auth_date` is older than
 * MAX_AUTH_AGE_SECONDS, per Telegram's own recommendation, so a captured
 * old payload can't be replayed indefinitely.
 */
export function verifyTelegramAuth(payload: Record<string, unknown>, botToken: string): boolean {
  const { hash, ...rest } = payload;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/i.test(hash)) return false;

  const authDate = Number(rest.auth_date);
  if (!Number.isFinite(authDate)) return false;
  const ageSeconds = Math.floor(Date.now() / 1000) - authDate;
  if (ageSeconds > MAX_AUTH_AGE_SECONDS || ageSeconds < -60) return false; // small clock-skew allowance, not a wide-open future date

  const dataCheckString = Object.keys(rest)
    .filter((key) => rest[key] !== undefined && rest[key] !== null)
    .sort()
    .map((key) => `${key}=${rest[key]}`)
    .join("\n");

  const secretKey = createHash("sha256").update(botToken).digest();
  const computedHash = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  const a = Buffer.from(computedHash, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyWalletEvent(body: string, timestamp: string, signature: string, secret: string | undefined, now = Date.now()) {
  if (!secret || secret.length < 32 || !/^\d{10}$/.test(timestamp) || !/^[a-f0-9]{64}$/.test(signature)) return false;
  if (Math.abs(Math.floor(now / 1000) - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + "." + body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

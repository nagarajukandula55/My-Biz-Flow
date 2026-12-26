"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  PARTNER_SESSION_COOKIE,
  PARTNER_SESSION_MAX_AGE_SECONDS,
  createPartnerSessionToken,
} from "@/lib/partnerSession";
import { findPartnerByLoginIdentifier } from "@/lib/partnerData";
import { findLoginAccount, verifyLoginPassword } from "@/lib/partnerLoginAccount";
import { getPartnerHomePath } from "@/lib/partnerHome";
import { prisma } from "@/lib/prisma";
import { requestLoginOtp, verifyLoginOtp } from "@/lib/whatsappOtp";
import { isOtpLoginEnabledForPartner } from "@/lib/telecalling/whatsappGate";
import { verifyCustomerLogin, setCustomerSession } from "@/lib/fieldForce/customerAuth";
import { verifyProviderLogin, setProviderSession } from "@/lib/fieldForce/providerAuth";
import { guardedPasswordAttempt } from "@/lib/passwordAttemptGuard";

function loginOtpRequestError(reason: "not_configured" | "send_failed" | "rate_limited"): string {
  if (reason === "not_configured") return "WhatsApp OTP login isn't available right now.";
  if (reason === "rate_limited") return "Please wait 60 seconds before requesting another OTP. Only five accepted OTPs are allowed per hour.";
  return "WhatsApp could not accept the OTP request. Check the approved OTP template and WhatsApp Business configuration, then try again.";
}

/**
 * Real partner login — universal across every business type. There is one
 * login form for the whole platform: it looks a partner up by their public
 * <PREFIX>#### id (SC0001, FF0001, VND0001, ...) OR their registered login
 * contact number (never the internal BIZ###-<PREFIX>#### key — see
 * partnerData.ts), verifies the password hash, and sets the session cookie
 * to their real partner id.
 *
 * Where the signed-in partner LANDS depends on their business type, not a
 * single hardcoded dashboard: an SC#### id (Service Centre) lands in the
 * Service Centre module, an FF#### id (Field Force) lands in Field Force,
 * and so on for every type the Designer's PartnerType.defaultModules
 * config lists — see getPartnerHomePath(). This is also the ONLY login for
 * a module like Service Centre: there is no separate staff sign-in for
 * that module anymore (a single business logs in once; every user of that
 * business shares this one login), so this same path already covers what
 * a "Service Centre login" needs to do.
 *
 * If mustChangePassword is still set (true for every account until their
 * first password change — signup never collects one, see /signup), routes
 * to /change-password instead of the module home; that flow computes and
 * redirects to the same module home once the password is set.
 */
export async function signInAsPartner(formData: FormData) {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  let partner: Awaited<ReturnType<typeof findLoginAccount>>;
  let verified = false;
  try {
    partner = await findLoginAccount(identifier);
    if (partner) {
      const candidate = partner;
      verified = Boolean(await guardedPasswordAttempt("partner", candidate.id, async () =>
        await verifyLoginPassword(candidate.id, password) ? candidate : null));
    }
  } catch (error) {
    console.error("[partner-login] Account lookup failed", error instanceof Error ? error.name : "unknown");
    redirect("/login?error=server_misconfigured");
  }
  if (!partner || !verified) {
    redirect("/login?error=invalid_credentials");
  }

  // If PARTNER_SESSION_SECRET is misconfigured (unset/misnamed), this
  // throws -- previously unguarded, so a real partner logging in with
  // valid credentials got a raw 500 instead of a page that says what's
  // actually wrong. This is the ONE place that's ever hit for a genuine
  // partner login (viewing partner pages as Super Admin bypasses session
  // verification entirely — see requirePartnerSession.ts — so that path
  // never surfaced a missing secret).
  let token: string;
  try {
    token = await createPartnerSessionToken(partner.id);
  } catch {
    redirect("/login?error=server_misconfigured");
  }
  try {
    await prisma.partner.update({ where: { id: partner.id }, data: { lastLoginAt: new Date() }, select: { id: true } });
  } catch (error) {
    console.error("[partner-login] Login update failed", error instanceof Error ? error.name : "unknown");
    redirect("/login?error=server_misconfigured");
  }
  (await cookies()).set(PARTNER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PARTNER_SESSION_MAX_AGE_SECONDS,
  });

  if (partner.mustChangePassword) {
    redirect("/change-password");
  }

  let home = "/partner/" + encodeURIComponent(partner.id) + "/dashboard";
  try { home = await getPartnerHomePath(partner); }
  catch (error) { console.error("[partner-login] Home lookup failed", error instanceof Error ? error.name : "unknown"); }
  redirect(home);
}

/** Lightweight unified login dispatcher. Role-specific sessions remain isolated. */
export async function signInFromUnifiedLogin(formData: FormData) {
  const role = String(formData.get("role") ?? "business");
  const partnerId = String(formData.get("partnerId") ?? "").trim();
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (role === "customer") {
    const customer = await verifyCustomerLogin(partnerId, identifier, password);
    if (!customer) redirect("/login?error=invalid_credentials&role=customer");
    await setCustomerSession(partnerId, customer.id);
    redirect(`/partner/${partnerId}/field-force/customer/bookings`);
  }

  if (role === "provider") {
    const provider = await verifyProviderLogin(partnerId, identifier, password);
    if (!provider) redirect("/login?error=invalid_credentials&role=provider");
    await setProviderSession(partnerId, provider.id);
    await prisma.provider.update({ where: { id: provider.id }, data: { lastLoginAt: new Date() } });
    redirect(`/partner/${partnerId}/field-force/provider/dashboard`);
  }

  return signInAsPartner(formData);
}

/** Clears the partner session cookie and returns to the public login page. */
export async function signOutAction() {
  (await cookies()).delete(PARTNER_SESSION_COOKIE);
  redirect("/login");
}

/**
 * Step 1 of WhatsApp OTP login — a second login METHOD alongside
 * password/Google/Telegram above, not a replacement for any of them (see
 * WhatsAppOtpLoginForm.tsx, rendered next to the password form on
 * /login). Looks the phone up the same way the password form does
 * (findPartnerByLoginIdentifier), then sends a code via requestLoginOtp.
 * Deliberately returns `{ ok: true }` even when no partner matches this
 * number, AND when a partner matches but Super Admin hasn't enabled OTP
 * login for them yet (PartnerWhatsAppMessaging.otpLoginEnabled) — same
 * "don't confirm whether an account exists" posture as any login-adjacent
 * lookup — so the UI always just says "code sent" and lets step 2's
 * verify fail generically instead.
 */
export async function requestPartnerWhatsAppOtpAction(phone: string): Promise<{ ok: boolean; error?: string }> {
  const trimmed = phone.trim();
  if (!trimmed) return { ok: false, error: "Enter your registered WhatsApp number." };

  const partner = await findPartnerByLoginIdentifier(trimmed);
  if (!partner) return { ok: true };
  if (!(await isOtpLoginEnabledForPartner(partner.id))) return { ok: true };

  const result = await requestLoginOtp(partner.id, "partner-login", partner.id, trimmed);
  if (!result.sent) {
    return {
      ok: false,
      error: loginOtpRequestError(result.reason),
    };
  }
  return { ok: true };
}

/**
 * Step 2 of WhatsApp OTP login — verifies the code and, on success, signs
 * the partner in exactly like signInAsPartner above (same session cookie,
 * same lastLoginAt stamp, same mustChangePassword/home-path redirect).
 */
export async function verifyPartnerWhatsAppOtpAction(phone: string, code: string): Promise<void | { error?: string }> {
  const partner = await findPartnerByLoginIdentifier(phone.trim());
  if (!partner) return { error: "Incorrect or expired code." };

  const result = await verifyLoginOtp(partner.id, "partner-login", partner.id, code);
  if (!result.verified) return { error: "Incorrect or expired code." };

  let token: string;
  try {
    token = await createPartnerSessionToken(partner.id);
  } catch {
    return { error: "Sign-in is temporarily unavailable due to a server configuration issue." };
  }
  (await cookies()).set(PARTNER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PARTNER_SESSION_MAX_AGE_SECONDS,
  });

  await prisma.partner.update({ where: { id: partner.id }, data: { lastLoginAt: new Date() }, select: { id: true } });

  if (partner.mustChangePassword) redirect("/change-password");
  redirect(await getPartnerHomePath(partner));
}

/** Unified OTP actions. Phone-only login is allowed only when the number maps
 * to exactly one active account of the selected role; this avoids guessing a
 * tenant when the same number exists under multiple businesses. */
export async function requestUnifiedWhatsAppOtpAction(role: string, phone: string): Promise<{ ok: boolean; error?: string }> {
  const trimmed = phone.trim();
  if (!trimmed) return { ok: false, error: "Enter your registered WhatsApp number." };
  if (role === "business") return requestPartnerWhatsAppOtpAction(trimmed);
  if (!(role === "customer" || role === "provider")) return { ok: false, error: "Select a valid account type." };
  const matches = role === "customer"
    ? await prisma.customer.findMany({ where: { phone: trimmed }, select: { id: true, partnerId: true } })
    : await prisma.provider.findMany({ where: { phone: trimmed, status: "active" }, select: { id: true, partnerId: true } });
  if (matches.length !== 1) return { ok: true };
  const account = matches[0];
  if (!(await isOtpLoginEnabledForPartner(account.partnerId))) return { ok: true };
  const result = await requestLoginOtp(account.partnerId, `unified-${role}-login`, account.id, trimmed);
  return result.sent ? { ok: true } : { ok: false, error: loginOtpRequestError(result.reason) };
}

export async function verifyUnifiedWhatsAppOtpAction(role: string, phone: string, code: string): Promise<void | { error?: string }> {
  const trimmed = phone.trim();
  if (role === "business") return verifyPartnerWhatsAppOtpAction(trimmed, code);
  if (role !== "customer" && role !== "provider") return { error: "Incorrect or expired code." };
  const matches = role === "customer"
    ? await prisma.customer.findMany({ where: { phone: trimmed }, select: { id: true, partnerId: true } })
    : await prisma.provider.findMany({ where: { phone: trimmed, status: "active" }, select: { id: true, partnerId: true } });
  if (matches.length !== 1) return { error: "Incorrect or expired code." };
  const account = matches[0];
  const purpose = role === "customer" ? "unified-customer-login" : "unified-provider-login";
  const result = await verifyLoginOtp(account.partnerId, purpose, account.id, code);
  if (!result.verified) return { error: "Incorrect or expired code." };
  if (role === "customer") {
    await setCustomerSession(account.partnerId, account.id);
    redirect(`/partner/${account.partnerId}/field-force/customer/bookings`);
  }
  await setProviderSession(account.partnerId, account.id);
  await prisma.provider.update({ where: { id: account.id }, data: { lastLoginAt: new Date() } });
  redirect(`/partner/${account.partnerId}/field-force/provider/dashboard`);
}

/**
 * Customer self-signup/login for the Field Force marketplace — mirrors
 * src/app/login/actions.ts's cookie-session pattern (httpOnly, sameSite lax,
 * id-in-cookie), scoped to one partner's storefront. Same demo-honesty
 * scoping as partner login: a real session table/expiry/revocation system
 * doesn't exist yet, this is a cookie holding a Customer id.
 */
import { cookies } from "next/headers";
import { guardedPasswordAttempt } from "@/lib/passwordAttemptGuard";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/passwords";
import { getNextNumber } from "@/lib/designer/numbering";
import { FIELD_FORCE_SESSION_MAX_AGE_SECONDS, createCustomerSessionToken, verifyCustomerSessionToken } from "@/lib/fieldForce/session";

export const CUSTOMER_SESSION_COOKIE = "mbf_ff_customer_session";

export async function setCustomerSession(partnerId: string, customerId: string): Promise<void> {
  const token = await createCustomerSessionToken(partnerId, customerId);
  (await cookies()).set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: FIELD_FORCE_SESSION_MAX_AGE_SECONDS,
  });
}

export async function createCustomerAccount(
  partnerId: string,
  input: { name: string; phone: string; email?: string; password: string }
) {
  const existing = await prisma.customer.findUnique({ where: { partnerId_phone: { partnerId, phone: input.phone } } });
  if (existing) {
    if (existing.passwordHash) throw new Error("An account with this phone number already exists — try logging in.");
    // Ops onboarded this customer without a login before — let signup claim it.
    return prisma.customer.update({
      where: { id: existing.id },
      data: { passwordHash: hashPassword(input.password), name: input.name, email: input.email || existing.email },
    });
  }
  return prisma.customer.create({
    data: {
      customerCode: await getNextNumber("field-force.customer", partnerId, { prefix: "SS", separator: "none", financialYearFormat: "none", sequenceDigits: 4, sequenceStart: 1, suffix: "" }),
      partnerId, name: input.name, phone: input.phone, email: input.email || null, passwordHash: hashPassword(input.password),
    },
  });
}

export async function verifyCustomerLogin(partnerId: string, phone: string, password: string) {
  const customer = await prisma.customer.findUnique({ where: { partnerId_phone: { partnerId, phone } } });
  if (!customer || !customer.passwordHash) return null;
  return guardedPasswordAttempt("field-force-customer", customer.id, async () =>
    verifyPassword(password, customer.passwordHash!) ? customer : null);
}

/**
 * Looks a Customer up by phone for WhatsApp OTP login — deliberately does
 * NOT require passwordHash to be set (unlike verifyCustomerLogin), since an
 * ops-onboarded customer with no password yet (see createCustomerAccount's
 * "claim an existing record" branch) still has a real phone number OTP can
 * prove ownership of on its own.
 */
export async function findCustomerByPhone(partnerId: string, phone: string) {
  return prisma.customer.findUnique({ where: { partnerId_phone: { partnerId, phone } } });
}

export async function getCurrentCustomer(partnerId: string) {
  const session = await verifyCustomerSessionToken((await cookies()).get(CUSTOMER_SESSION_COOKIE)?.value);
  if (!session || session.partnerId !== partnerId) return null;
  const customer = await prisma.customer.findUnique({ where: { id: session.principalId } });
  if (!customer || customer.partnerId !== partnerId) return null;
  return customer;
}

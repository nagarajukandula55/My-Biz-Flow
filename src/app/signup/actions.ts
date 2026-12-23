"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { provisionSignup } from "@/lib/signupProvisioning";
import { getPlan } from "@/lib/plansData";
import { getPartner, updatePartnerSubscription } from "@/lib/partnerData";
import { getPartnerType } from "@/lib/designer/partnerTypesData";
import { resolveReferrer } from "@/lib/referrals";
import { sendPartnerWelcomeEmail } from "@/lib/email";
import {
  PARTNER_SESSION_COOKIE,
  PARTNER_SESSION_MAX_AGE_SECONDS,
  createPartnerSessionToken,
} from "@/lib/partnerSession";
import { notifyAdmins } from "@/lib/platformSettings";
import { newPartnerApplicationMessage } from "@/lib/telegramTemplates";
import { verifyDealerReferralToken } from "@/lib/dealerPortal";
import { getWholesaleReferralProgram } from "@/lib/wholesaleReferrals";
import { getWholesaleCustomer } from "@/lib/wholesaleData";

function redirectSignupError(type: string, error: string, planId?: string, dealerInvite?: string, referralCode?: string): never {
  const query = new URLSearchParams({ error });
  if (planId) query.set("planId", planId);
  if (dealerInvite) query.set("dealerInvite", dealerInvite);
  if (referralCode) query.set("ref", referralCode);
  redirect(`${type ? `/signup/${encodeURIComponent(type)}` : "/signup"}?${query.toString()}`);
}

/**
 * Real "register your business" action. No password is collected here — one
 * is generated internally and never shown; the new partner is signed
 * straight into a real session and redirected to /change-password to set
 * their own, so there's no generated password to copy/type anywhere.
 *
 * Every Partner Type signs up directly now — the PartnerSignupRequest
 * admin-approval gate (src/lib/partnerSignupRequestsData.ts) is
 * deliberately bypassed here for the time being, regardless of a given
 * PartnerType's own `requiresApproval` flag, so no signup (including
 * referral-driven ones) gets stuck in a pending queue. The approval code
 * path itself is left in place, unused, in case a specific partner type
 * needs it reinstated later — re-add the `if (partnerType?.requiresApproval)`
 * branch to bring it back for that type.
 */
export async function registerBusiness(formData: FormData) {
  const partnerTypeId = String(formData.get("partnerTypeId") ?? "").trim();
  const businessName = String(formData.get("businessName") ?? "").trim();
  const addressLine = String(formData.get("addressLine") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const state = String(formData.get("state") ?? "").trim();
  const pincode = String(formData.get("pincode") ?? "").trim();
  const gstin = String(formData.get("gstin") ?? "").trim();
  const businessEmail = String(formData.get("businessEmail") ?? "").trim();
  const businessContact = String(formData.get("businessContact") ?? "").trim();
  const loginContact = String(formData.get("loginContact") ?? "").trim();
  const referralCode = String(formData.get("referralCode") ?? "").trim();
  const selectedPlanId = String(formData.get("selectedPlanId") ?? "").trim();
  const dealerInviteToken = String(formData.get("dealerInviteToken") ?? "").trim();
  // Multi-select checkboxes — every ticked box posts under the same name.
  // Left unvalidated here on purpose: parseProductDomains() (partnerData)
  // drops anything unknown and falls back to ELECTRONICS if nothing was
  // ticked, so the signup can never be blocked on it.
  const productDomains = formData.getAll("productDomains").map((v) => String(v));

  if (!partnerTypeId || !businessName || !city || !state || !pincode || !businessEmail || !businessContact || !loginContact) {
    redirectSignupError(partnerTypeId, "missing_required", selectedPlanId, dealerInviteToken, referralCode);
  }

  const partnerType = await getPartnerType(partnerTypeId);
  if (!partnerType || partnerType.status !== "Active") {
    redirectSignupError("", "business_type_unavailable");
  }
  const selectedPlan = selectedPlanId ? await getPlan(selectedPlanId) : null;
  if (selectedPlanId && (!selectedPlan || !partnerType.planIds.includes(selectedPlanId))) {
    redirectSignupError(partnerTypeId, "invalid_plan", undefined, dealerInviteToken, referralCode);
  }

  let dealerInvite: Awaited<ReturnType<typeof verifyDealerReferralToken>> | undefined;
  if (dealerInviteToken) {
    try { dealerInvite = await verifyDealerReferralToken(dealerInviteToken); }
    catch { redirect(`/signup/${encodeURIComponent(partnerTypeId)}?error=invalid_dealer_invite`); }
    const [program, distributor, referringDealer] = await Promise.all([
      getWholesaleReferralProgram(dealerInvite.partnerId),
      getPartner(dealerInvite.partnerId),
      dealerInvite.referrerCustomerId ? getWholesaleCustomer(dealerInvite.partnerId, dealerInvite.referrerCustomerId) : Promise.resolve(null),
    ]);
    const requiredModules = ["wholesale-b2b", "inventory", "pos", "billing"];
    const planSupportsDealerWorkflows = selectedPlan?.isPublic && requiredModules.every((module) => selectedPlan.includedModuleSlugs.includes(module));
    if (!distributor || distributor.status !== "Active" || !program || program.dealerPartnerTypeId !== dealerInvite.partnerTypeId ||
      partnerType.id !== dealerInvite.partnerTypeId || (dealerInvite.referrerCustomerId ? !referringDealer?.isActive : false) || !selectedPlanId || !planSupportsDealerWorkflows ||
      requiredModules.some((module) => !partnerType.defaultModules.includes(module))) {
      redirect(`/dealer-portal/refer/${encodeURIComponent(dealerInviteToken)}?error=dealer_setup_incomplete`);
    }
  }

  // Server-side validation for this type's own custom signup fields — the
  // form marks required ones with the `required` attribute, but that's
  // client-side only, so re-check here from the PartnerType's own
  // customSignupFields rather than trusting the submitted set of names.
  const customFieldValues: Record<string, string> = {};
  for (const field of partnerType?.customSignupFields ?? []) {
    const value = String(formData.get(`custom_${field.key}`) ?? "").trim();
    if (field.required && !value) {
      redirectSignupError(partnerTypeId, "missing_required", selectedPlanId, dealerInviteToken, referralCode);
    }
    if (value && field.type === "select" && !field.options?.includes(value)) {
      redirectSignupError(partnerTypeId, "invalid_choice", selectedPlanId, dealerInviteToken, referralCode);
    }
    if (value) customFieldValues[field.key] = value;
  }

  // No self-referral, no fabricated match — an unknown/malformed code
  // simply resolves to undefined and the signup proceeds as organic. The
  // code may name either a referring Partner (REF-<id>) or a telecalling
  // agent (their loginId, e.g. "AGT001") — see resolveReferrer.
  const referrer = dealerInvite ? undefined : referralCode ? await resolveReferrer(referralCode) : undefined;
  const input = {
    partnerTypeId,
    businessName,
    addressLine,
    city,
    state,
    pincode,
    gstin,
    businessEmail,
    businessContact,
    loginContact,
    productDomains,
    customFieldValues,
    referredByPartnerId: dealerInvite?.partnerId ?? (referrer?.type === "PARTNER" ? referrer.id : undefined),
    referredByStaffId: referrer?.type === "STAFF" ? referrer.id : undefined,
    distributorPartnerId: dealerInvite?.partnerId,
    referringDealerCustomerId: dealerInvite?.referrerCustomerId,
  };

  let partnerId: string;
  // Check signing configuration before creating an account with no usable login.
  // This token is discarded and is never sent to a browser.
  await createPartnerSessionToken("signup-preflight");
  try {
    const result = await provisionSignup(input);
    partnerId = result.id;
    if (selectedPlanId && selectedPlan) {
      const createdPartner = await getPartner(partnerId);
      await updatePartnerSubscription(partnerId, {
        subscriptionStatus: "PastDue",
        trialStartAt: createdPartner?.trialStartAt ?? null,
        trialEndAt: createdPartner?.trialEndAt ?? null,
        // Subscription checkout accepts only Yearly / TwoYearly cycles. Start
        // dealer invitations on a valid Yearly quote; the owner can switch to
        // TwoYearly before paying from the subscription screen.
        billingCycle: "Yearly",
        planId: selectedPlan.id,
        offerId: null,
      });
    }
  } catch (error) {
    const failure = error as { code?: string; meta?: { target?: unknown } };
    const target = failure.meta?.target;
    const duplicateContact = failure.code === "P2002" &&
      (Array.isArray(target) ? target.includes("loginContact") || target.includes("login_contact") :
        typeof target === "string" && /login_?contact/i.test(target));
    const preserve = new URLSearchParams();
    if (selectedPlanId) preserve.set("planId", selectedPlanId);
    if (dealerInviteToken) preserve.set("dealerInvite", dealerInviteToken);
    preserve.set("error", duplicateContact ? "contact_taken" : "registration_failed");
    redirect(`/signup/${encodeURIComponent(partnerTypeId)}?${preserve.toString()}`);
  }

  // Best-effort — sendPartnerWelcomeEmail never throws — but awaited
  // (rather than fire-and-forget) since redirect() below throws to
  // navigate, and a serverless function invocation can end before a
  // dangling background promise completes.
  await sendPartnerWelcomeEmail({ to: businessEmail, businessName, partnerId });

  // Ops-facing "new partner application" ping to every admin chat
  // (notifyAdmins — main ops group + any extra admin chats) — same
  // best-effort, never-throws posture as contact/actions.ts's own ops
  // alert. The "new_partner_application" template/alert type has existed
  // in telegramTemplateDefs.ts/telegram.ts since the original Telegram
  // build but was never actually wired to a real signup, so every new
  // partner signing up has been invisible to ops until now.
  try {
    await notifyAdmins(await newPartnerApplicationMessage({ businessName, partnerTypeName: partnerType?.id ?? partnerTypeId }));
  } catch {
    // Best-effort — the account is already created either way.
  }

  // No password field at signup, so there's nothing for the visitor to
  // type in to "log in" right after registering — sign them straight into
  // a real session (same token issuance as a normal login) and land them
  // on the forced first-time password screen directly, instead of
  // surfacing the generated password on-screen for them to copy and then
  // separately visit /login with it.
  // The partner account itself is already created by this point (row
  // inserted, welcome email sent) -- if session-token creation fails (e.g.
  // PARTNER_SESSION_SECRET misconfigured), send them to /login instead of
  // a raw 500; their account still exists, they can sign in once it's
  // fixed. See login/actions.ts's matching guard for why this path was
  // previously unguarded and never noticed (Super Admin's view-any-partner
  // bypass never exercises real partner-session signing).
  let token: string;
  try {
    token = await createPartnerSessionToken(partnerId);
  } catch {
    redirect("/login?error=server_misconfigured");
  }
  (await cookies()).set(PARTNER_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PARTNER_SESSION_MAX_AGE_SECONDS,
  });

  redirect("/change-password?welcome=1");
}

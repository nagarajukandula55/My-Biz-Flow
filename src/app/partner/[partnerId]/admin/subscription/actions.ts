"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPendingAnyPayCheckout } from "@/lib/anyPaySubscription";
import { getPartner } from "@/lib/partnerData";
import { getPartnerType } from "@/lib/designer/partnerTypesData";
import { listPlans } from "@/lib/plansData";
import { BILLING_CYCLES, type BillingCycle } from "@/lib/subscriptionData";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";

export async function chooseSubscriptionAction(partnerId: string, formData: FormData) {
  await requireSessionPartnerId(partnerId);
  const planId = String(formData.get("planId") ?? "").trim();
  const billingCycle = String(formData.get("billingCycle") ?? "").trim() as BillingCycle;
  if (!planId || !billingCycle) throw new Error("Choose a plan and a billing cycle");
  // Reject anything but Yearly/TwoYearly server-side too -- the UI only
  // renders BILLING_CYCLES as radio options, but a raw POST could still try
  // to smuggle in a removed cycle (e.g. "Monthly") without this check.
  if (!BILLING_CYCLES.includes(billingCycle)) throw new Error("Invalid billing cycle");

  const partner = await getPartner(partnerId);
  if (!partner) throw new Error("Partner not found");

  const type = await getPartnerType(partner.partnerTypeId);
  const plans = await listPlans();
  if (!type?.planIds.includes(planId) || !plans.some(p => p.id === planId)) throw new Error("Plan is not available.");
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM partners WHERE id = ${partnerId} FOR UPDATE`;
    if (await hasPendingAnyPayCheckout(tx, partnerId)) throw new Error("Complete or reconcile the pending ANy Pay checkout before changing plans.");
    await tx.partner.update({ where: { id: partnerId }, data: { subscriptionStatus: "PastDue", billingCycle, planId } });
  });

  revalidatePath(`/partner/${partnerId}/admin/subscription`);
  revalidatePath("/admin/subscribers");
  redirect(`/partner/${partnerId}/admin/subscription?saved=1`);
}

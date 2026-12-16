import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPartner } from "@/lib/partnerData";
import { computePartnerDueAmount, SUBSCRIPTION_GST_RATE_PERCENT } from "@/lib/subscriptionData";
import { env } from "@/lib/env";
import { anyPayInclusiveLines } from "@/lib/anyPayAmounts";
import { enqueuePaymentDelivery } from "@/lib/paymentDeliveryQueue";

const OWNER = "__platform_anypay__";
const MODULE = "subscription-checkouts";
type Checkout = {
  id: string; status: "Pending" | "Paid"; planId: string; billingCycle: string;
  offerId: string | null; amount: number; planName: string; invoiceId?: string; renewalKey?: string; periodEnd?: string;
};
const json = (value: Checkout) => value as unknown as Prisma.InputJsonValue;
export async function getAnyPayPeriod(partnerId: string) {
  const row = await prisma.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: {
    partnerId: OWNER, moduleSlug: "subscription-periods", recordKey: partnerId } } });
  return row?.data as unknown as { periodEnd: string; planId: string } | undefined;
}
const keyFor = (partnerId: string) => ({ partnerId: OWNER, moduleSlug: MODULE, recordKey: partnerId });

export async function purchaseWithAnyPay(partnerId: string, renewalKey?: string) {
  const partner = await getPartner(partnerId);
  if (!partner) throw new Error("Partner not found.");
  const due = await computePartnerDueAmount(partner);
  const key = keyFor(partnerId);
  const checkout = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM partners WHERE id = ${partnerId} FOR UPDATE`;
    const current = await tx.partner.findUniqueOrThrow({ where: { id: partnerId } });
    if (renewalKey) {
      const renewal = await tx.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: {
        partnerId: OWNER, moduleSlug: "subscription-renewals", recordKey: partnerId + ":" + renewalKey } } });
      if (renewal) {
        const saved = renewal.data as unknown as Checkout;
        if (saved.status === "Paid") return saved;
      }
    }
    const record = await tx.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: key } });
    const previous = record?.data as unknown as Checkout | undefined;
    if (previous?.status === "Paid" && current.subscriptionStatus === "Active" && (!renewalKey || previous.renewalKey === renewalKey)) return previous;
    const renewing = Boolean(renewalKey) && current.subscriptionStatus === "Active";
    if ((!renewing && current.subscriptionStatus !== "PastDue") || !current.planId || !current.billingCycle ||
        current.planId !== partner.planId || current.billingCycle !== partner.billingCycle || current.offerId !== partner.offerId)
      throw new Error("Choose a plan before purchasing.");
    if (previous?.status === "Pending") {
      if (previous.planId !== current.planId || previous.billingCycle !== current.billingCycle || previous.offerId !== current.offerId)
        throw new Error("An earlier checkout requires reconciliation.");
      return previous;
    }
    if (!due || !Number.isSafeInteger(due.amount) || due.amount <= 0) throw new Error("This plan cannot be priced.");
    const end = new Date(Math.max(Date.now(), previous?.status === "Paid" && previous.planId === current.planId && previous.periodEnd ? Date.parse(previous.periodEnd) : 0));
    end.setUTCFullYear(end.getUTCFullYear() + (current.billingCycle === "TwoYearly" ? 2 : 1));
    const next: Checkout = { id: randomUUID(), status: "Pending", planId: current.planId,
      billingCycle: current.billingCycle, offerId: current.offerId, amount: due.amount, planName: due.planName, periodEnd: end.toISOString(), ...(renewalKey ? { renewalKey } : {}) };
    await tx.businessRecord.upsert({ where: { partnerId_moduleSlug_recordKey: key }, update: { data: json(next) },
      create: { ...key, data: json(next) } });
    if (renewalKey) await tx.businessRecord.create({ data: {
      partnerId: OWNER, moduleSlug: "subscription-renewals", recordKey: partnerId + ":" + renewalKey, data: json(next)
    } });
    return next;
  });
  if (checkout.status === "Paid") return { ok: true as const, alreadyPaid: true };
  const ref = "anypay:" + checkout.id;
  // The accounting service owns the ledger. A timeout is retried with the same reference.
  const response = await fetch(env.centralApiUrl(), {
    method: "POST", headers: { Authorization: "Bearer " + env.centralApiKey(), "Content-Type": "application/json" },
    body: JSON.stringify({
      externalOrderId: ref, externalSource: "my-biz-flow",
      customer: { name: partner.businessName, email: partner.businessEmail || undefined,
        phone: partner.businessContact || undefined, state: partner.state,
        gstin: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test((partner.gstin || "").trim().toUpperCase())
          ? partner.gstin!.trim().toUpperCase() : undefined },
      lines: anyPayInclusiveLines("Subscription - " + checkout.planName + " (" + checkout.billingCycle + ")", checkout.amount, SUBSCRIPTION_GST_RATE_PERCENT, "997331"),
      payment: { method: "WALLET", amount: checkout.amount, reference: ref, walletOwnerId: partnerId }
    }), cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = String(result.error || "");
    if (/insufficient|balance|wallet not found/i.test(message)) return { ok: false as const, needsFunds: true };
    throw new Error("Payment could not be confirmed. Retry this checkout or contact support.");
  }
  if (!result.invoiceId || result.status !== "PAID") throw new Error("Payment requires reconciliation. Retry this checkout.");
  const recorded = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM partners WHERE id = ${partnerId} FOR UPDATE`;
    const record = await tx.businessRecord.findUniqueOrThrow({ where: { partnerId_moduleSlug_recordKey: key } });
    const saved = record.data as unknown as Checkout;
    if (saved.id !== checkout.id) throw new Error("Checkout requires reconciliation.");
    if (saved.status === "Paid") return false;
    const current = await tx.partner.findUniqueOrThrow({ where: { id: partnerId } });
    if (current.planId !== checkout.planId || current.billingCycle !== checkout.billingCycle || current.offerId !== checkout.offerId)
      throw new Error("Subscription changed. Contact support to reconcile the wallet debit.");
    const capturedAt = new Date();
    const prior = await tx.subscriptionPayment.count({ where: { partnerId } });
    await tx.subscriptionPayment.create({ data: { partnerId, razorpayPaymentId: ref, amount: checkout.amount, currency: "INR", capturedAt } });
    const dealer = prior === 0 ? await tx.distributorDealerRelationship.findUnique({
      where: { dealerPartnerId: partnerId }, select: { distributorPartnerId: true, wholesaleCustomerId: true, referrerCustomerId: true }
    }) : null;
    const referringDealer = dealer?.referrerCustomerId ? await tx.distributorDealerRelationship.findUnique({
      where: { wholesaleCustomerId: dealer.referrerCustomerId }, select: { dealerPartnerId: true }
    }) : null;
    const networkId = dealer ? referringDealer?.dealerPartnerId ?? dealer.distributorPartnerId : null;
    const referrer = prior !== 0 || (!dealer && !env.walletCommissionEnabled()) ? undefined :
      networkId ? { type: "PARTNER" as const, id: networkId } :
      current.referredByPartnerId ? { type: "PARTNER" as const, id: current.referredByPartnerId } :
      current.referredByStaffId ? { type: "STAFF" as const, id: current.referredByStaffId } : undefined;
    await enqueuePaymentDelivery(tx, { partnerId, razorpayPaymentId: ref, amount: checkout.amount,
      planName: checkout.planName, billingCycle: checkout.billingCycle, capturedAt: capturedAt.toISOString(), referrer, accountingRecorded: true });
    await tx.partner.update({ where: { id: partnerId }, data: { subscriptionStatus: "Active" } });
    if (dealer) await tx.wholesaleReferralReward.updateMany({
      where: { partnerId: dealer.distributorPartnerId, referredCustomerId: dealer.wholesaleCustomerId, status: "Pending" },
      data: { status: "Qualified", qualifyingSubscriptionPaymentId: ref, qualifyingSubscriptionAmount: checkout.amount * 100,
        rewardPercentBps: 1000, rewardAmount: Math.round(checkout.amount * 100 * 1000 / 10000), qualifiedAt: capturedAt }
    });
    await tx.businessRecord.update({ where: { id: record.id }, data: { data: json({ ...checkout, status: "Paid", invoiceId: result.invoiceId }) } });
    if (checkout.periodEnd) {
      const periodKey = { partnerId: OWNER, moduleSlug: "subscription-periods", recordKey: partnerId };
      const period = { periodEnd: checkout.periodEnd, planId: checkout.planId };
      await tx.businessRecord.upsert({ where: { partnerId_moduleSlug_recordKey: periodKey },
        create: { ...periodKey, data: period }, update: { data: period } });
    }
    if (checkout.renewalKey) await tx.businessRecord.updateMany({ where: {
      partnerId: OWNER, moduleSlug: "subscription-renewals", recordKey: partnerId + ":" + checkout.renewalKey
    }, data: { data: json({ ...checkout, status: "Paid", invoiceId: result.invoiceId }) } });
    return true;
  }, { maxWait: 5000, timeout: 10000 });
  if (recorded) {
    const { processPaymentDelivery } = await import("@/lib/paymentDeliveryQueue");
    const { sendPaymentDelivery } = await import("@/lib/subscriptionPaymentReceipt");
    try { for (let i = 0; i < 3; i++) if (!await processPaymentDelivery(sendPaymentDelivery, ref)) break; } catch { /* durable jobs remain */ }
  }
  return { ok: true as const, alreadyPaid: !recorded };
}

export async function hasPendingAnyPayCheckout(tx: Prisma.TransactionClient, partnerId: string) {
  const key = keyFor(partnerId);
  const record = await tx.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: key } });
  return (record?.data as unknown as Checkout | undefined)?.status === "Pending";
}

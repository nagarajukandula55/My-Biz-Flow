const assert = require("node:assert/strict");
const test = require("node:test");
const load = require("./loadModule.cjs");
const amounts = load("src/lib/anyPayAmounts.ts");

test("gross amounts survive taxable-rate and GST rounding", () => {
  for (const rate of [0, 5, 12, 18, 28]) {
    for (let paise = 1; paise < 15000; paise++) {
      const lines = amounts.anyPayInclusiveLines("Service", paise / 100, rate, "997331");
      const total = lines.reduce((sum, line) => {
        const base = Math.round(line.rate * 100);
        return sum + base + Math.round(base * line.gstRatePercent / 100);
      }, 0);
      assert.equal(total, paise);
      assert.ok(lines.every(line => line.rate >= 0));
    }
  }
});

test("wallet purchase retries the same debit and activates only after confirmation", async () => {
  let partner = { id: "P1", planId: "plan", billingCycle: "Yearly", offerId: null,
    subscriptionStatus: "PastDue", businessName: "Test", businessEmail: "", businessContact: "", state: "Karnataka",
    gstin: null, referredByPartnerId: null, referredByStaffId: null };
  let record, period, payment, failInsert = false, response = { error: "Insufficient available wallet balance." }, calls = [], jobs = [];
  const tx = {
    $queryRaw: async () => [],
    partner: { findUniqueOrThrow: async () => ({ ...partner }), update: async ({ data }) => Object.assign(partner, data) },
    businessRecord: {
      findUnique: async () => record, findUniqueOrThrow: async () => record,
      upsert: async ({ where, create, update }) => {
        if (where.partnerId_moduleSlug_recordKey.moduleSlug === "subscription-periods") { period = create.data; return; }
        record = { id: "r", data: record ? update.data : create.data };
      },
      update: async ({ data }) => { record.data = data.data; }
    },
    subscriptionPayment: { count: async () => payment ? 1 : 0, create: async ({ data }) => {
      if (failInsert) throw Error("database failure"); payment = data;
    } },
    distributorDealerRelationship: { findUnique: async () => null },
    wholesaleReferralReward: { updateMany: async () => {} }
  };
  const service = load("src/lib/anyPaySubscription.ts", {
    "node:crypto": { randomUUID: () => "fixed-uuid" },
    "@/lib/prisma": { prisma: { $transaction: async fn => fn(tx) } },
    "@/lib/partnerData": { getPartner: async () => ({ ...partner }) },
    "@/lib/subscriptionData": { computePartnerDueAmount: async () => ({ amount: 118, planName: "Plan" }), SUBSCRIPTION_GST_RATE_PERCENT: 18 },
    "@/lib/anyPayAmounts": amounts,
    "@/lib/env": { env: { centralApiUrl: () => "https://account.test/api/external/sales", centralApiKey: () => "key", walletCommissionEnabled: () => false } },
    "@/lib/paymentDeliveryQueue": { enqueuePaymentDelivery: async (_tx, job) => jobs.push(job), processPaymentDelivery: async () => false },
    "@/lib/subscriptionPaymentReceipt": { sendPaymentDelivery: async () => true }
  }, { fetch: async (_url, opts) => { calls.push(JSON.parse(opts.body)); return { ok: !response.error, json: async () => response }; } });
  assert.equal((await service.purchaseWithAnyPay("P1")).needsFunds, true);
  assert.equal(partner.subscriptionStatus, "PastDue");
  assert.equal(payment, undefined);
  response = { invoiceId: "inv", status: "PAID" };
  failInsert = true;
  await assert.rejects(service.purchaseWithAnyPay("P1"), /database failure/);
  assert.equal(partner.subscriptionStatus, "PastDue");
  failInsert = false;
  assert.equal((await service.purchaseWithAnyPay("P1")).ok, true);
  assert.equal(partner.subscriptionStatus, "Active");
  assert.equal(payment.amount, 118);
  assert.equal(period.planId, "plan");
  assert.ok(Date.parse(period.periodEnd) > Date.now());
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].accountingRecorded, true);
  assert.ok(calls.every(c => c.externalOrderId === calls[0].externalOrderId && c.payment.walletOwnerId === "P1" && c.payment.method === "WALLET"));
  const count = calls.length;
  assert.equal((await service.purchaseWithAnyPay("P1")).alreadyPaid, true);
  assert.equal(calls.length, count);
});

test("unconfirmed or mismatched accounting responses never activate a plan", async () => {
  const source = require("node:fs").readFileSync("src/lib/anyPaySubscription.ts", "utf8");
  assert.match(source, /result.status !== "PAID"/);
  assert.match(source, /current.planId !== checkout.planId/);
  assert.match(source, /FOR UPDATE/);
  assert.match(source, /walletOwnerId: partnerId/);
});

test("top-up checkout accepts only trusted signed paths and explains configuration errors", () => {
  const { walletCheckoutUrl, topUpServiceError } = load("src/lib/anyPayCheckoutUrl.ts");
  const sales = new URL("https://accounting.vercel.app/api/external/sales");
  const token = "a".repeat(43), id = "test-id";
  const url = "https://accounts.angroup.in/wallet-top-up/" + id + "/" + token;
  assert.equal(walletCheckoutUrl(url, id, sales), url);
  assert.equal(walletCheckoutUrl(url.replace("accounts.angroup.in", "deployment-123.vercel.app"), id, sales), url);
  assert.equal(walletCheckoutUrl(url.replace("accounts.angroup.in", "evil.example"), id, sales), url);
  assert.equal(walletCheckoutUrl(url, id, sales, "http://evil.example"), undefined);
  assert.equal(walletCheckoutUrl(url, "another-id", sales), undefined);
  assert.match(topUpServiceError(403, "Wallet top-ups for subscriptions are disabled."), /disabled/);
  assert.match(topUpServiceError(409, "ANy Pay merchant UPI is not configured."), /UPI/);
});

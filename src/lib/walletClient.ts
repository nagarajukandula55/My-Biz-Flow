import { walletCheckoutUrl } from "@/lib/anyPayCheckoutUrl";
import { env } from "@/lib/env";
import { postWithRetry } from "@/lib/centralApi";

const COMMISSION_PERCENT = 10;

export type WalletOwnerType = "PARTNER" | "TELECALLING_AGENT" | "FIELD_FORCE_PROVIDER";

export type WalletBalance = { available: string; pending: string; held: string; total: string };
export type WalletTransaction = {
  id: string;
  type: string;
  direction: "CREDIT" | "DEBIT";
  amount: string;
  status: "PENDING" | "AVAILABLE" | "REVERSED";
  availableAt: string;
  reason: string | null;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: string;
};
export type WalletTopUpRequest = { id: string; reference: string; amount: string; status: string; createdAt: string; checkoutUrl: string | null };
export type WalletStatement = {
  pagination?: { transactionPage: number; topUpPage: number; pageSize: number; transactionCount: number; topUpCount: number };
  unavailable?: boolean;
  wallet: { id: string; status: "ACTIVE" | "FROZEN" | "CLOSED"; withdrawable: boolean; frozenReason: string | null } | null;
  balance: WalletBalance;
  transactions: WalletTransaction[];
  topUps?: WalletTopUpRequest[];
};

const EMPTY_STATEMENT: WalletStatement = {
  unavailable: true,
  wallet: null,
  balance: { available: "0.00", pending: "0.00", held: "0.00", total: "0.00" },
  transactions: [],
};

/** Reads an owner's wallet balance + statement. Never throws — returns an empty/zero wallet if unconfigured or on error. */
export async function getWalletStatement(ownerType: WalletOwnerType, ownerId: string,
  pages?: { transactionPage: number; topUpPage: number }): Promise<WalletStatement> {
  let url: string | undefined;
  let key: string;
  try {
    url = env.centralApiWalletStatementUrl();
    key = env.centralApiKey();
  } catch {
    return EMPTY_STATEMENT;
  }
  if (!url) return EMPTY_STATEMENT;

  try {
    const params = new URLSearchParams({ ownerType, ownerId });
    if (pages) {
      params.set("pageSize", "10");
      params.set("transactionPage", String(pages.transactionPage));
      params.set("topUpPage", String(pages.topUpPage));
    }
    const res = await fetch(`${url}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return EMPTY_STATEMENT;
    const data = await res.json();
    const toRupees = (value: unknown) => {
      const paise = Number(value ?? 0);
      return Number.isFinite(paise) ? (paise / 100).toFixed(2) : "0.00";
    };
    const rawBalance = data.balance ?? {};
    const rawWallet = data.wallet;
    return {
      pagination: data.pagination,
      wallet: rawWallet
        ? {
            id: String(rawWallet.id),
            status: rawWallet.status,
            withdrawable: rawWallet.status === "ACTIVE",
            frozenReason: rawWallet.frozenReason ?? null,
          }
        : null,
      balance: {
        available: toRupees(rawBalance.available),
        pending: toRupees(rawBalance.pending),
        held: toRupees(rawBalance.held ?? rawBalance.outstanding),
        total: toRupees(rawBalance.total),
      },
      topUps: Array.isArray(data.topUps) ? data.topUps.map((t: { id: string; reference: string; amount: string; status: string; createdAt: string; checkoutUrl?: string }) => {
        let checkoutUrl: string | undefined;
        try { checkoutUrl = walletCheckoutUrl(t.checkoutUrl, t.id, new URL(env.centralApiUrl()), process.env.CENTRAL_API_PUBLIC_ORIGIN); } catch { /* unavailable */ }
        return { id: t.id, reference: t.reference, amount: toRupees(t.amount), status: t.status, createdAt: t.createdAt, checkoutUrl: checkoutUrl ?? null };
      }) : undefined,
      transactions: Array.isArray(data.transactions)
        ? data.transactions.map((transaction: Record<string, unknown>) => ({
            ...transaction,
            amount: toRupees(transaction.amount),
          }))
        : [],
    };
  } catch {
    return EMPTY_STATEMENT;
  }
}

/** Requests a withdrawal for an owner's own wallet. */
export async function requestWalletWithdrawal(
  ownerType: WalletOwnerType,
  ownerId: string,
  amount: number,
): Promise<{ ok: boolean; withdrawalId?: string; error?: string }> {
  let url: string | undefined;
  let key: string;
  try {
    url = env.centralApiWalletWithdrawalUrl();
    key = env.centralApiKey();
  } catch {
    return { ok: false, error: "Wallet withdrawals are not configured yet." };
  }
  if (!url) return { ok: false, error: "Wallet withdrawals are not configured yet." };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ ownerType, ownerId, amount }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data?.error || `Withdrawal request failed (${res.status}).` };
    return { ok: true, withdrawalId: data?.withdrawalId };
  } catch {
    return { ok: false, error: "Couldn't reach the wallet service. Try again shortly." };
  }
}

/**
 * Credits a 10% referral commission into the referrer's ANy Pay wallet
 * (held in the accounting app) when a referred partner makes their
 * first-ever captured subscription payment. Called from
 * src/lib/subscriptionPaymentReceipt.ts via the durable payment-delivery
 * queue (src/lib/paymentDeliveryQueue.ts), so a transient failure here
 * lands the job in "Review" for manual re-send rather than silently
 * losing the commission.
 *
 * Idempotent on `razorpayPaymentId` (passed as the credit's
 * idempotencyKey) — a retried delivery job can never double-credit.
 */
export async function creditReferralCommission(params: {
  referrer: { type: "PARTNER" | "STAFF"; id: string };
  referredPartnerId: string;
  razorpayPaymentId: string;
  amount: number;
  planName: string;
}): Promise<boolean> {
  let url: string | undefined;
  let key: string;
  try {
    url = env.centralApiWalletCreditUrl();
    key = env.centralApiKey();
  } catch {
    return false; // CENTRAL_API_KEY not set yet — expected pre-launch.
  }
  if (!url) return false; // Wallet credit URL not configured yet — expected pre-launch.

  // SubscriptionPayment.amount is stored in whole rupees here. The Admin
  // wallet ledger stores integer paise, so convert only at this boundary.
  const commissionRupees = (params.amount * COMMISSION_PERCENT) / 100;
  if (!Number.isSafeInteger(commissionRupees * 100) || commissionRupees <= 0) return false;
  const commissionPaise = commissionRupees * 100;

  return postWithRetry(
    url,
    key,
    {
      action: "credit",
      ownerType: params.referrer.type === "PARTNER" ? "PARTNER" : "TELECALLING_AGENT",
      ownerId: params.referrer.id,
      type: "REFERRAL_COMMISSION",
      amount: commissionPaise,
      idempotencyKey: `my-biz-flow:referral-commission:${params.razorpayPaymentId}`,
      reason: `${COMMISSION_PERCENT}% referral commission — ${params.referredPartnerId}'s first payment (${params.planName})`,
      referenceType: "subscription_payment",
      referenceId: params.razorpayPaymentId,
      memo: `Referral commission: ${params.referredPartnerId} first payment via ${params.referrer.type === "PARTNER" ? "partner" : "telecalling agent"} referral`,
    },
    { kind: "wallet referral commission", externalOrderId: params.razorpayPaymentId },
  );
}

/**
 * Credits a Field Force engineer's completed-job payout into their wallet —
 * SCAFFOLDING ONLY, not called from anywhere yet. Per explicit product
 * decision, engineer settlement stays manual for now (a Super Admin reads
 * Booking.providerPayout — see src/lib/fieldForce/commission.ts — and pays
 * the engineer outside the app); this function exists so wiring up
 * automatic crediting later is a one-line call at the booking-completion
 * site, not a new integration. Mirrors creditReferralCommission's
 * idempotency-key + postWithRetry/queue pattern exactly.
 */
export async function creditProviderPayout(params: {
  providerId: string;
  bookingId: string;
  amount: number;
  serviceName: string;
}): Promise<boolean> {
  let url: string | undefined;
  let key: string;
  try {
    url = env.centralApiWalletCreditUrl();
    key = env.centralApiKey();
  } catch {
    return false; // CENTRAL_API_KEY not set yet — expected pre-launch.
  }
  if (!url) return false; // Wallet credit URL not configured yet — expected pre-launch.

  return postWithRetry(
    url,
    key,
    {
      ownerType: "FIELD_FORCE_PROVIDER",
      ownerId: params.providerId,
      type: "FIELD_FORCE_PAYOUT",
      amount: params.amount,
      idempotencyKey: `my-biz-flow:field-force-payout:${params.bookingId}`,
      reason: `Job payout — ${params.serviceName} (Booking ${params.bookingId})`,
      referenceType: "field_force_booking",
      referenceId: params.bookingId,
      memo: `Field Force engineer payout for completed booking ${params.bookingId}`,
    },
    { kind: "wallet field-force payout", externalOrderId: params.bookingId },
  );
}

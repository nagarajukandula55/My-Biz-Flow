import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { StatusChip } from "@/components/StatusChip";
import { DashboardWidget } from "@/components/DashboardWidget";
import { notFound } from "next/navigation";
import { getPartner } from "@/lib/partnerData";
import { getPartnerType } from "@/lib/designer/partnerTypesData";
import { listPlans } from "@/lib/plansData";
import {
  getSubscriptionState,
  getOffer,
  computePartnerDueAmount,
  computeCyclePrice,
  currentMonthlyRate,
  isLaunchPricingActive,
  LAUNCH_PRICING_CUTOVER,
  BILLING_CYCLES,
  CYCLE_DISCOUNT_PCT,
  cycleLabel,
} from "@/lib/subscriptionData";
import { chooseSubscriptionAction } from "./actions";
import { getAnyPayPeriod } from "@/lib/anyPaySubscription";
import { AnyPayPurchaseButton } from "@/components/AnyPayPurchaseButton";
import { NoticeCard } from "@/components/NoticeCard";
import { env } from "@/lib/env";
// Real per-tier feature bullets (verbatim from AN-CRM's own plan
// definitions, see this file's own comment) and the tier-vs-price index
// this app already uses on /pricing -- reused here so the Subscription
// page's plan picker shows the same real features, not invented copy.
import { TIER_FEATURES, tierForPlan } from "@/lib/designer/pageTiers";

/** My Biz Flow is the seller on this one document — see src/lib/env.ts. */
const PLATFORM_BILLING_HEADER = `My Biz Flow — a unit of ${env.platformLegalEntityName()}`;

registerPage({
  id: "subscription.partner-view",
  moduleSlug: "platform",
  title: "Subscription — Partner View",
  path: "/partner/[partnerId]/admin/subscription",
  kind: "dashboard",
  superAdminOnly: false,
  customizableRegions: [],
  explanation:
    "Partner-facing subscription page: Partner Type, real trial countdown, and — once the Partner Type bundles Plans — a plan + billing cycle picker with real computed pricing (src/lib/subscriptionData.ts). Choose a plan and pay from your ANy Pay wallet."PastDue\" (payment pending offline) rather than pretending a charge happened; a Super Admin confirms payment from /admin/subscribers.",
  sourceFile: "src/app/partner/[partnerId]/admin/subscription/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function PartnerSubscriptionPage({ params }: { params: { partnerId: string } }) {
  const partner = await getPartner(params.partnerId);
  if (!partner) notFound();
  const partnerType = await getPartnerType(partner.partnerTypeId);
  const subState = getSubscriptionState(partner);
  const period = await getAnyPayPeriod(partner.id);
  const allPlans = await listPlans();
  const bundledPlans = allPlans.filter((p) => partnerType?.planIds.includes(p.id));
  const offer = partner.offerId ? await getOffer(partner.offerId) : undefined;
  const action = chooseSubscriptionAction.bind(null, partner.id);
  const due = ["PastDue", "Active"].includes(partner.subscriptionStatus) ? await computePartnerDueAmount(partner) : undefined;

  const statusVariant =
    subState.status === "Active" ? "success" : subState.status === "Trial" ? "warning" : subState.status === "Trial Expired" || subState.status === "PastDue" ? "danger" : "neutral";

  return (
    <AppShell topbarTitle="Subscription">
      <div>
        <h1 className="font-display text-2xl font-bold text-text">Subscription</h1>
        <p className="mt-1 text-sm text-text-muted">
          Your account&apos;s Partner Type, subscription status, and (once you convert off trial) billing cycle.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DashboardWidget label="Partner Type" value={partnerType?.id ?? partner.partnerTypeId} />
          <DashboardWidget label="Partner ID" value={partner.id} />
          <DashboardWidget
            label="Subscription"
            value={subState.status}
            trend={
              subState.daysLeftInTrial !== null
                ? { direction: subState.isTrialExpired ? "down" : "up", label: `${subState.daysLeftInTrial} day(s) left` }
                : undefined
            }
          />
        </div>

        <div className="mt-6 rounded-lg border border-border bg-bg-raised p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-text">{partnerType?.id ?? partner.partnerTypeId}</h2>
              {partnerType?.description && <p className="mt-1 text-sm text-text-muted">{partnerType.description}</p>}
            </div>
            <StatusChip label={subState.status} variant={statusVariant} />
          </div>

          {partnerType && (
            <div className="mt-5">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
                Modules enabled
              </div>
              <div className="flex flex-wrap gap-1.5">
                {partnerType.defaultModules.map((slug) => (
                  <StatusChip key={slug} label={slug} variant="teal" />
                ))}
              </div>
            </div>
          )}
        </div>

        {partner.subscriptionStatus === "Active" && partner.planId && partner.billingCycle && (
          <div className="mt-6">
            <NoticeCard tone="success" title="✅ Your plan is active">
              {allPlans.find((p) => p.id === partner.planId)?.name ?? partner.planId} —{" "}
              {cycleLabel(partner.billingCycle)}
              {offer ? ` — offer "${offer.name}" applied` : ""}
            </NoticeCard>
            {period && period.planId === partner.planId && <p className="mt-3 text-sm text-text-muted">Paid through {new Date(period.periodEnd).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>}
            {due && <div className="mt-4"><AnyPayPurchaseButton partnerId={partner.id} amount={due.amount} renewal /></div>}
          </div>
        )}

        {partner.subscriptionStatus === "PastDue" && (
          <div className="mt-6 rounded-lg border border-danger/40 bg-danger/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{PLATFORM_BILLING_HEADER}</p>
            <h2 className="font-display text-base font-bold text-text">Payment pending</h2>
            <p className="mt-2 text-sm text-text-muted">
              You&apos;ve chosen {allPlans.find((p) => p.id === partner.planId)?.name ?? partner.planId} (
              {cycleLabel(partner.billingCycle ?? "")}
              ).
              {offer ? ` Offer "${offer.name}" applied.` : ""}
            </p>
            {due && (
              <p className="mt-3 text-xs text-text-muted">
                ₹{due.baseAmount.toLocaleString("en-IN")} + ₹{due.gstAmount.toLocaleString("en-IN")} GST (18%) = <strong className="text-text">₹{due.amount.toLocaleString("en-IN")}</strong>
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {due ? (
                <AnyPayPurchaseButton partnerId={partner.id} amount={due.amount} />
              ) : (
                <p className="text-xs text-text-muted">Could not compute an amount due — contact us to complete payment.</p>
              )}
              <a href="#change-plan" className="text-xs font-semibold text-accent underline underline-offset-2">
                Change plan
              </a>
            </div>
            <p className="mt-2 text-xs text-text-muted">
              Closed the payment window without paying? Pick a different plan or billing cycle below any time before
              trying again.
            </p>
          </div>
        )}

        {(partner.subscriptionStatus === "Trial" || subState.isTrialExpired || partner.subscriptionStatus === "PastDue") && (
          <div id="change-plan" className="mt-6 rounded-lg border border-border bg-bg-raised p-5">
            <h2 className="font-display text-base font-bold text-text">
              {partner.subscriptionStatus === "PastDue" ? "Change plan" : "Choose a plan to continue"}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {partner.subscriptionStatus === "PastDue"
                ? "Pick a different plan or billing cycle — this replaces your current pending choice."
                : subState.isTrialExpired
                  ? "Your trial has ended — choose a plan and billing cycle to keep using My Biz Flow."
                  : "You're currently on a free trial. Choose a plan and billing cycle any time to convert early."}
            </p>

            {bundledPlans.length === 0 ? (
              <p className="mt-4 text-sm text-text-muted">
                Your Partner Type has no Plans bundled yet — contact us to get pricing set up.
              </p>
            ) : (
              <form action={action} className="mt-4 space-y-4">
                {isLaunchPricingActive() && (
                  <p className="text-xs font-semibold text-success">
                    Launch pricing is live — the discounted rates below apply until{" "}
                    {LAUNCH_PRICING_CUTOVER.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.
                  </p>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {bundledPlans.map((p, i) => {
                    const tier = tierForPlan(p.id, i, bundledPlans.length);
                    const features = TIER_FEATURES[tier];
                    const rate = currentMonthlyRate(p);
                    const onLaunchRate = rate !== p.price;
                    return (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-start gap-2 rounded-md border border-border bg-bg p-3 text-sm text-text"
                      >
                        <input type="radio" name="planId" value={p.id} required className="mt-0.5 h-4 w-4 accent-accent" />
                        <span>
                          <span className="block font-semibold">{p.name}</span>
                          <span className="block text-xs text-text-muted">
                            ₹{rate.toLocaleString("en-IN")}/mo base
                            {onLaunchRate && (
                              <>
                                {" "}
                                <span className="line-through">₹{p.price.toLocaleString("en-IN")}</span> launch price
                              </>
                            )}
                          </span>
                          <span className="mt-1.5 block space-y-0.5 text-xs text-text-muted">
                            {BILLING_CYCLES.map((c) => (
                              <span key={c} className="block">
                                {cycleLabel(c)}: ₹{computeCyclePrice(rate, c).toLocaleString("en-IN")}
                                {" "}total ({CYCLE_DISCOUNT_PCT[c]}% off) + 18% GST
                              </span>
                            ))}
                          </span>
                          <ul className="mt-2 space-y-1">
                            {features.map((feature) => (
                              <li key={feature} className="flex items-start gap-1.5 text-xs text-text">
                                <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-accent" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {BILLING_CYCLES.map((c) => (
                    <label
                      key={c}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-bg p-3 text-sm text-text"
                    >
                      <input type="radio" name="billingCycle" value={c} required className="h-4 w-4 accent-accent" />
                      {cycleLabel(c)} ({CYCLE_DISCOUNT_PCT[c]}% off)
                    </label>
                  ))}
                </div>
                <p className="text-xs text-text-muted">
                  Yearly and 2-Year totals shown above already include the discount — that&apos;s the real amount
                  charged, not the plan&apos;s monthly rate multiplied out
                  {offer ? `, plus your active offer "${offer.name}" applied at checkout` : ""}.
                </p>
                <button type="submit" className="btn-accent">
                  {partner.subscriptionStatus === "PastDue" ? "Update plan choice" : "Choose plan"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { StatusChip } from "@/components/StatusChip";
import { registerPage } from "@/lib/designer/registry";
import { getPartner } from "@/lib/partnerData";
import { listReferredPartners, referralCodeForPartner, referralLinkForPartner } from "@/lib/referrals";

export const dynamic = "force-dynamic";

registerPage({
  id: "platform.referrals",
  moduleSlug: "platform",
  title: "Referrals",
  path: "/partner/[partnerId]/referrals",
  kind: "dashboard",
  superAdminOnly: false,
  customizableRegions: [],
  explanation:
    "Standalone partner referral page visible in the main navigation. Shows the signed-in partner's referral code/link and referred accounts. Referral links open the public signup picker with the ref value preserved through business-type selection and signup.",
  sourceFile: "src/app/partner/[partnerId]/referrals/page.tsx",
});

export default async function ReferralsPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const partner = await getPartner(params.partnerId);
  if (!partner) notFound();

  const referrals = await listReferredPartners(partner.id);
  const code = referralCodeForPartner(partner.id);
  const link = referralLinkForPartner(partner.id);

  return (
    <AppShell topbarTitle="Referrals">
      <div className="mbf-page">
        <h1 className="font-display text-2xl font-bold text-text">Referrals</h1>
        <p className="mt-1 max-w-2xl text-sm text-text-muted">
          Share your referral link. When someone registers through it, the referral is attached to their account
          automatically. A 10% commission is credited only on that referred account&apos;s first captured subscription
          payment.
        </p>

        <div className="mt-6 grid max-w-3xl gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-bg-raised p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Referral code</div>
            <p className="mt-2 break-all font-mono text-lg font-bold text-text">{code}</p>
          </div>
          <div className="rounded-lg border border-border bg-bg-raised p-5 sm:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-text-muted">Referral link</div>
            <p className="mt-2 break-all rounded-md bg-bg px-3 py-2 font-mono text-sm text-text">{link}</p>
            <p className="mt-2 text-xs text-text-muted">
              The link carries <code>ref={code}</code>; it is preserved when the visitor chooses a business type.
            </p>
          </div>
        </div>

        <div className="mt-8 max-w-3xl">
          <h2 className="font-display text-lg font-bold text-text">Accounts referred by you</h2>
          {referrals.length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-border bg-bg-raised p-5 text-sm text-text-muted">
              No referred accounts yet. Share the link above to get started.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-bg-raised text-xs uppercase tracking-wide text-text-muted">
                  <tr>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Partner ID</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Subscription</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.map((referral) => (
                    <tr key={referral.id} className="border-t border-border">
                      <td className="px-4 py-3 font-semibold text-text">{referral.businessName}</td>
                      <td className="px-4 py-3 font-mono text-text-muted">{referral.id}</td>
                      <td className="px-4 py-3"><StatusChip label={referral.status} variant={referral.status === "Active" ? "success" : "neutral"} /></td>
                      <td className="px-4 py-3"><StatusChip label={referral.subscriptionStatus} variant={referral.subscriptionStatus === "Active" ? "success" : referral.subscriptionStatus === "PastDue" ? "danger" : "warning"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-8 max-w-3xl rounded-lg border border-teal/30 bg-teal/5 p-4 text-sm text-text">
          Referral ownership is based on the account&apos;s saved referrer, not on who later shares a code. Self-referrals
          and unknown codes do not create a commission.
        </div>
      </div>
    </AppShell>
  );
}

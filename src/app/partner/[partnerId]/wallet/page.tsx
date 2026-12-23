import { AnyPayTopUpHistory } from "@/components/AnyPayTopUpHistory";
import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { getWalletStatement } from "@/lib/walletClient";
import { env } from "@/lib/env";
import { AnyPayTopUp } from "@/components/AnyPayTopUp";
import { WalletClient } from "./WalletClient";

registerPage({
  id: "platform.wallet",
  moduleSlug: "platform",
  title: "Wallet",
  path: "/partner/[partnerId]/wallet",
  kind: "dashboard",
  superAdminOnly: false,
  customizableRegions: [],
  explanation:
    "The partner's own ANy Pay wallet — real money, not promo credit. Shows referral commission (10% on a referred partner's first payment) and any manual adjustments, with a withdrawal request form. Balance/statement are read live from AN-Accounting's wallet ledger (src/lib/walletClient.ts); this app never stores the balance itself.",
  sourceFile: "src/app/partner/[partnerId]/wallet/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function WalletPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const { wallet, balance, transactions, topUps, unavailable } = await getWalletStatement("PARTNER", params.partnerId);

  return (
    <AppShell topbarTitle="Wallet">
      <div className="space-y-6 p-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text">Wallet balance</h1>
          <p className="mt-1 max-w-[65ch] text-sm text-text-muted">
            View your ANy Pay balance, top-ups and referral credits. Use available funds for eligible purchases and renewals.
          </p>
        </div>
        {unavailable ? <p role="alert" className="text-sm text-amber-700">Wallet balance is temporarily unavailable. Please refresh shortly.</p> : <><AnyPayTopUpHistory topUps={topUps} /><AnyPayTopUp partnerId={params.partnerId} /><WalletClient
          partnerId={params.partnerId}
          wallet={wallet}
          balance={balance}
          transactions={transactions}
          withdrawalsEnabled={env.walletWithdrawalEnabled()}
        /></>}
      </div>
    </AppShell>
  );
}

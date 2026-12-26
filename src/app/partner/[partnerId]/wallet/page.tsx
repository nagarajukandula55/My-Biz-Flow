import { AnyPayTopUpHistory } from "@/components/AnyPayTopUpHistory";
import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { getWalletStatement } from "@/lib/walletClient";
import { env } from "@/lib/env";
import { AnyPayTopUp } from "@/components/AnyPayTopUp";
import { WalletClient } from "./WalletClient";
import Link from "@/components/NoPrefetchLink";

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

function pageNumber(value: string | undefined) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 && number <= 1000000 ? number : 1;
}

export default async function WalletPage({ params: requestParams, searchParams }: {
  params: Promise<{ partnerId: string }>; searchParams: Promise<{ transactions?: string; topUps?: string; view?: string }>;
}) {
  const params = await requestParams;
  const query = await searchParams;
  const transactionPage = pageNumber(query.transactions), topUpPage = pageNumber(query.topUps);

  const { wallet, balance, transactions, topUps, unavailable, pagination } = await getWalletStatement("PARTNER", params.partnerId, { transactionPage, topUpPage });
  function pages(kind: "transactions" | "topUps", current: number, count: number) {
    const total = Math.max(1, Math.ceil(count / (pagination?.pageSize ?? 10)));
    const href = (page: number) => {
      const search = new URLSearchParams({ transactions: String(transactionPage), topUps: String(topUpPage), view: kind });
      search.set(kind, String(page));
      return "?" + search.toString();
    };
    return <nav aria-label={kind === "topUps" ? "Top-up pages" : "Transaction pages"} className="mt-3 flex items-center gap-3 text-sm">
      {current > 1 && <Link className="text-accent underline" href={href(current - 1)}>Previous</Link>}
      <span>Page {current} of {total}</span>
      {current < total && <Link className="text-accent underline" href={href(current + 1)}>Next</Link>}
    </nav>;
  }

  return (
    <AppShell topbarTitle="Wallet">
      <div className="space-y-6 p-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text">Wallet balance</h1>
          <p className="mt-1 max-w-[65ch] text-sm text-text-muted">
            View your ANy Pay balance, top-ups and referral credits. Use available funds for eligible purchases and renewals.
          </p>
        </div>
        {unavailable ? <p role="alert" className="text-sm text-amber-700">Wallet balance is temporarily unavailable. Please refresh shortly.</p> : <WalletClient
          partnerId={params.partnerId}
          wallet={wallet}
          balance={balance}
          transactions={transactions}
          withdrawalsEnabled={env.walletWithdrawalEnabled()}
          statementExpanded={query.view === "transactions"}
          statementPagination={pagination && pages("transactions", transactionPage, pagination.transactionCount)}
        >
          <AnyPayTopUp partnerId={params.partnerId} />
          <AnyPayTopUpHistory topUps={topUps} expanded={query.view === "topUps"}
            pagination={pagination && pages("topUps", topUpPage, pagination.topUpCount)} />
        </WalletClient>}
      </div>
    </AppShell>
  );
}

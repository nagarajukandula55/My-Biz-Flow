import type { WalletStatement } from "@/lib/walletClient";

const dateFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const labels: Record<string, string> = {
  PENDING: "Awaiting payment report", PAYMENT_REPORTED: "Awaiting bank verification",
  CONFIRMED: "Wallet credited", REJECTED: "Not verified", EXPIRED: "Link expired",
};

export function AnyPayTopUpHistory({ topUps }: { topUps: WalletStatement["topUps"] }) {
  return <section className="space-y-3 rounded-lg border border-border bg-bg-raised p-5">
    <h2 className="font-display text-lg font-bold text-text">ANy Pay top-up requests</h2>
    <p className="text-sm text-text-muted">Requests appear here before credit. A payment report requires bank verification. Check an existing request before paying again.</p>
    {!topUps ? <p role="alert" className="text-sm text-danger">Top-up history is unavailable. Refresh or contact support before paying again.</p> :
      !topUps.length ? <p className="text-sm text-text-muted">No top-up requests found.</p> :
      <ul className="divide-y divide-border">{topUps.map(t => <li key={t.id} className="space-y-1 py-3">
        <div className="flex flex-wrap justify-between gap-2"><strong>{rupees.format(Number(t.amount))}</strong><span className="text-sm">{labels[t.status] ?? t.status}</span></div>
        <p className="break-all text-xs text-text-muted">{t.reference} · {dateFormat.format(new Date(t.createdAt))} IST</p>
        {t.checkoutUrl && <a className="text-sm text-accent underline" href={t.checkoutUrl}>View existing request</a>}
      </li>)}</ul>}
    <a className="text-sm text-accent underline" href="?refresh=1">Refresh status</a>
  </section>;
}

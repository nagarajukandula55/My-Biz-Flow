import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { DataTable, type Column, type Row } from "@/components/DataTable";
import type { StatusVariant } from "@/components/StatusChip";
import { listBusinessRecords } from "@/lib/businessRecords";
import { getInvoiceBalance } from "@/lib/sample-data/billing-payments";

registerPage({
  id: "billing.reports.outstanding",
  moduleSlug: "billing",
  title: "Billing — Reports — Outstanding / AR Aging",
  path: "/partner/[partnerId]/billing/reports/outstanding",
  kind: "dashboard",
  superAdminOnly: false,
  customizableRegions: [{ key: "columns", label: "Table columns" }],
  explanation: "Every invoice with a balance greater than zero, aggregated per contact and bucketed by days overdue (0-30 / 31-60 / 61-90 / 90+) — computed in-memory from Billing invoices + payments, no separate ledger table. Bucket is colour-coded green (Not Due) through red (90+) so the oldest debt reads at a glance; see Credit Accounts for the per-contact credit-limit rollup.",
  sourceFile: "src/app/partner/[partnerId]/billing/reports/outstanding/page.tsx",
});

export const dynamic = "force-dynamic";

const BUCKET_VARIANT: Record<string, StatusVariant> = {
  "Not Due": "success",
  "0-30": "teal",
  "31-60": "warning",
  "61-90": "amber",
  "90+": "danger",
};

const AGING_COLUMNS: Column[] = [
  { key: "invoiceId", label: "Invoice", type: "relation-link" },
  { key: "contact", label: "Contact", type: "text" },
  { key: "dueDate", label: "Due Date", type: "date" },
  { key: "daysOverdue", label: "Days Overdue", type: "text" },
  { key: "bucket", label: "Bucket", type: "select-chip", chipVariantMap: BUCKET_VARIANT },
  { key: "balance", label: "Balance Due", type: "currency" },
];

function inRange(date: string, from?: string, to?: string): boolean {
  if (!date) return true;
  if (from && date < from) return false;
  if (to && date > to) return false;
  return true;
}

function bucketFor(days: number): string {
  if (days <= 0) return "Not Due";
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

export default async function OutstandingReportPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams?: Promise<{ from?: string; to?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const { from, to } = searchParams ?? {};
  const [invoices, payments] = await Promise.all([
    listBusinessRecords(params.partnerId, "billing"),
    listBusinessRecords(params.partnerId, "billing-payments"),
  ]);

  const today = Date.now();
  const rows: Row[] = [];
  let totalOutstanding = 0;

  for (const inv of invoices) {
    const id = String(inv["id"]);
    const { balance } = getInvoiceBalance(payments, id, Number(inv["totalAmount"] ?? 0));
    if (balance <= 0) continue;
    const dueDate = String(inv["dueDate"] ?? "");
    if (!inRange(dueDate, from, to)) continue;
    const daysOverdue = dueDate ? Math.floor((today - new Date(dueDate).getTime()) / 86400000) : 0;
    totalOutstanding += balance;
    rows.push({
      invoiceId: id,
      contact: inv["customer"],
      dueDate,
      daysOverdue,
      bucket: bucketFor(daysOverdue),
      balance,
    });
  }

  rows.sort((a, b) => Number(b["daysOverdue"]) - Number(a["daysOverdue"]));

  return (
    <AppShell topbarTitle="Outstanding / AR Aging">
      <div>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-muted">Due From</span>
            <input
              type="date"
              name="from"
              defaultValue={from ?? ""}
              className="rounded-md border border-border bg-bg px-3 py-2 text-sm font-mono text-text outline-none focus:border-teal"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-text-muted">Due To</span>
            <input
              type="date"
              name="to"
              defaultValue={to ?? ""}
              className="rounded-md border border-border bg-bg px-3 py-2 text-sm font-mono text-text outline-none focus:border-teal"
            />
          </label>
          <button type="submit" className="btn-outline">Apply</button>
          {(from || to) && (
            <a href={`/partner/${params.partnerId}/billing/reports/outstanding`} className="btn-outline">Clear</a>
          )}
        </form>
        <p className="mt-4 text-sm text-text-muted">
          Total outstanding: <span className="font-mono font-semibold text-text">₹{totalOutstanding.toLocaleString("en-IN")}</span> across {rows.length} unpaid invoice{rows.length === 1 ? "" : "s"}.
        </p>
        <div className="mt-4">
          <DataTable columns={AGING_COLUMNS} rows={rows} />
        </div>
      </div>
    </AppShell>
  );
}

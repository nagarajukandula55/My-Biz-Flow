import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { DeleteBusinessRecordButton } from "@/components/DeleteBusinessRecordButton";
import {
  getBillingPaymentDetailFields,
  getBillingPaymentTimeline,
  billingPaymentRelated,
  billingPaymentColumns,
} from "@/lib/sample-data/billing-payments";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";

registerPage({
  id: "billing.payments.detail",
  moduleSlug: "billing",
  title: "Billing — Payments — Detail",
  path: "/partner/[partnerId]/billing/payments/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
  ],
  explanation: "Read-only detail view of a single Billing payment, rendered via the shared RecordDetail component, with Edit and Delete actions in the header.",
  sourceFile: "src/app/partner/[partnerId]/billing/payments/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function BillingPaymentDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const record = await getBusinessRecord(params.partnerId, "billing-payments", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields(
    "billing.payments.detail",
    getBillingPaymentDetailFields(record),
    billingPaymentColumns
  );
  const timeline = getBillingPaymentTimeline();
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle="Payments">
      <div>
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={billingPaymentRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">Payment detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/billing/payments`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link href={`/partner/${params.partnerId}/billing/payments/${params.recordId}/edit`} className="btn-outline">
                  Edit
                </Link>
                <DeleteBusinessRecordButton
                  partnerId={params.partnerId}
                  moduleSlug="billing-payments"
                  recordKey={params.recordId}
                  recordLabel={recordLabel}
                />
              </div>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}

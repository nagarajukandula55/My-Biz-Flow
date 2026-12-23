import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { DeleteBusinessRecordButton } from "@/components/DeleteBusinessRecordButton";
import {
  getQuotationDetailFields,
  getSalesDocTimeline,
  salesDocRelated,
  quotationColumns,
} from "@/lib/sample-data/billing-sales-documents";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";
import { ConvertQuotationButton } from "./ConvertQuotationButton";

registerPage({
  id: "billing.quotations.detail",
  moduleSlug: "billing",
  title: "Billing — Quotations — Detail",
  path: "/partner/[partnerId]/billing/quotations/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
  ],
  explanation: "Read-only detail view of a single Quotation, rendered via the shared RecordDetail component, with Edit, View document and Delete actions in the header.",
  sourceFile: "src/app/partner/[partnerId]/billing/quotations/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function QuotationDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const record = await getBusinessRecord(params.partnerId, "billing-quotations", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields(
    "billing.quotations.detail",
    getQuotationDetailFields(record),
    quotationColumns
  );
  const timeline = getSalesDocTimeline("Quotation");
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle="Quotations">
      <div>
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={salesDocRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">Quotation detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/billing/quotations`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link href={`/partner/${params.partnerId}/billing/quotations/${params.recordId}/document`} className="btn-outline">
                  View document
                </Link>
                <Link href={`/partner/${params.partnerId}/billing/quotations/${params.recordId}/edit`} className="btn-outline">
                  Edit
                </Link>
                <ConvertQuotationButton partnerId={params.partnerId} quotationId={params.recordId} />
                <DeleteBusinessRecordButton
                  partnerId={params.partnerId}
                  moduleSlug="billing-quotations"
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

import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { DeleteBusinessRecordButton } from "@/components/DeleteBusinessRecordButton";
import { getAccountingGstDetailFields, getAccountingGstTimeline, accountingGstRelated, accountingGstColumns } from "@/lib/sample-data/accounting-gst";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";

registerPage({
  id: "accounting-gst.detail",
  moduleSlug: "accounting-gst",
  title: "Accounting / GST Compliance — Detail",
  path: "/partner/[partnerId]/accounting-gst/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
    { key: "related-records", label: "Related records rail" },
  ],
  explanation: "Read-only detail view of a single gst return, rendered via the shared RecordDetail component (field grid + activity timeline), with Edit and Delete actions in the header.",
  sourceFile: "src/app/partner/[partnerId]/accounting-gst/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function AccountingGstDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const mod = await getModule("accounting-gst");
  const record = await getBusinessRecord(params.partnerId, "accounting-gst", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields("accounting-gst.detail", getAccountingGstDetailFields(record), accountingGstColumns);
  const timeline = getAccountingGstTimeline(record);
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle={mod?.label ?? "Accounting / GST Compliance"}>
      <div>

        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={accountingGstRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">GST Return detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/accounting-gst`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link
                  href={`/partner/${params.partnerId}/accounting-gst/${params.recordId}/edit`}
                  className="btn-outline"
                >
                  Edit
                </Link>
                <DeleteBusinessRecordButton partnerId={params.partnerId} moduleSlug="accounting-gst" recordKey={params.recordId} recordLabel={recordLabel} />
              </div>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}

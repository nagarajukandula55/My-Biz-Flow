import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { DeleteBusinessRecordButton } from "@/components/DeleteBusinessRecordButton";
import {
  getGstItcDetailFields,
  getGstItcTimeline,
  gstItcRelated,
  gstItcColumns,
} from "@/lib/sample-data/accounting-gst-itc";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";

registerPage({
  id: "accounting-gst.itc.detail",
  moduleSlug: "accounting-gst",
  title: "GST — ITC Register — Detail",
  path: "/partner/[partnerId]/accounting-gst/itc/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
  ],
  explanation: "Read-only detail view of a single ITC entry, rendered via the shared RecordDetail component, with Edit and Delete actions in the header.",
  sourceFile: "src/app/partner/[partnerId]/accounting-gst/itc/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function GstItcDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const tierGate = await renderTierGate(params.partnerId, "accounting-gst.itc.detail", "ITC Register");
  if (tierGate) return <AppShell topbarTitle="ITC Register">{tierGate}</AppShell>;
  const record = await getBusinessRecord(params.partnerId, "accounting-gst-itc", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields(
    "accounting-gst.itc.detail",
    getGstItcDetailFields(record),
    gstItcColumns
  );
  const timeline = getGstItcTimeline();
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle="ITC Register">
      <div>
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={gstItcRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">ITC entry detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/accounting-gst/itc`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link href={`/partner/${params.partnerId}/accounting-gst/itc/${params.recordId}/edit`} className="btn-outline">
                  Edit
                </Link>
                <DeleteBusinessRecordButton
                  partnerId={params.partnerId}
                  moduleSlug="accounting-gst-itc"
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

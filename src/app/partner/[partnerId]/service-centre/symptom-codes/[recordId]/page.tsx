import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import {
  getScSymptomCodeDetailFields,
  getScSymptomCodeTimeline,
  scSymptomCodeRelated,
  scSymptomCodeColumns,
} from "@/lib/sample-data/service-centre-symptom-codes";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";

registerPage({
  id: "service-centre.symptom-codes.detail",
  moduleSlug: "service-centre",
  title: "Symptom Codes — Detail",
  path: "/partner/[partnerId]/service-centre/symptom-codes/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
  ],
  explanation: "Read-only detail view of a single symptom code.",
  sourceFile: "src/app/partner/[partnerId]/service-centre/symptom-codes/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function ScSymptomCodeDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const record = await getBusinessRecord(params.partnerId, "service-centre-symptom-codes", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields(
    "service-centre.symptom-codes.detail",
    getScSymptomCodeDetailFields(record),
    scSymptomCodeColumns
  );
  const timeline = getScSymptomCodeTimeline(record);
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle="Symptom Codes">
      <div>
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={scSymptomCodeRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">Symptom code detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/service-centre/symptom-codes`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link
                  href={`/partner/${params.partnerId}/service-centre/symptom-codes/${params.recordId}/edit`}
                  className="btn-outline"
                >
                  Edit
                </Link>
              </div>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}

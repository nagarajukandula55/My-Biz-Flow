import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { DeleteBusinessRecordButton } from "@/components/DeleteBusinessRecordButton";
import { getEducationDetailFields, getEducationTimeline, educationRelated, educationColumns, type AttendanceEntry } from "@/lib/sample-data/education";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";
import { EnrollmentPanel } from "./EnrollmentPanel";

registerPage({
  id: "education.detail",
  moduleSlug: "education",
  title: "Education / Coaching — Detail",
  path: "/partner/[partnerId]/education/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
    { key: "related-records", label: "Related records rail" },
  ],
  explanation: "Read-only detail view of a single enrollment, rendered via the shared RecordDetail component (field grid + activity timeline), with Edit and Delete actions in the header.",
  sourceFile: "src/app/partner/[partnerId]/education/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function EducationDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const mod = await getModule("education");
  const record = await getBusinessRecord(params.partnerId, "education", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields("education.detail", getEducationDetailFields(record), educationColumns);
  const timeline = getEducationTimeline(record);
  const recordLabel = String(record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle={mod?.label ?? "Education / Coaching"}>
      <div>
        <EnrollmentPanel
          partnerId={params.partnerId}
          enrollmentId={params.recordId}
          feeAmount={Number(record["feeAmount"]) || 0}
          feeStatus={String(record["feeStatus"] ?? "Pending")}
          feeInvoiceId={record["feeInvoiceId"] ? String(record["feeInvoiceId"]) : undefined}
          initialAttendanceLog={(record["attendanceLog"] as AttendanceEntry[] | undefined) ?? []}
        />

        <div className="mt-8">
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={educationRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">Enrollment detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/education`} className="btn-outline">
                  &larr; Back
                </Link>
                <Link
                  href={`/partner/${params.partnerId}/education/${params.recordId}/edit`}
                  className="btn-outline"
                >
                  Edit
                </Link>
                <DeleteBusinessRecordButton partnerId={params.partnerId} moduleSlug="education" recordKey={params.recordId} recordLabel={recordLabel} />
              </div>
            </div>
          }
        />
        </div>
      </div>
    </AppShell>
  );
}

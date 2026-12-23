import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { inquiryFormFields, effectiveInquiryStatus } from "@/lib/sample-data/service-centre-inquiry";
import { applyCustomizations } from "@/lib/designer/customizations";
import { notFound, redirect } from "next/navigation";
import { getBusinessRecord } from "@/lib/businessRecords";
import { updateInquiryAction } from "../../actions";

registerPage({
  id: "service-centre.inquiries.edit",
  moduleSlug: "service-centre",
  title: "Inquiries — Edit",
  path: "/partner/[partnerId]/service-centre/inquiries/[recordId]/edit",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation:
    "The same config-driven RecordForm pre-populated with an existing inquiry's data, letting staff correct a typo'd name/phone/complaint/etc. Only an Open inquiry can be edited here — a Converted/Closed inquiry is read-only from the detail page on, same rule InquiryLifecycle.tsx enforces for status changes.",
  sourceFile: "src/app/partner/[partnerId]/service-centre/inquiries/[recordId]/edit/page.tsx",
});

export default async function EditInquiryPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const record = await getBusinessRecord(params.partnerId, "service-centre-inquiry", params.recordId);
  if (!record) notFound();
  if (effectiveInquiryStatus(record) !== "Open") {
    redirect(`/partner/${params.partnerId}/service-centre/inquiries/${params.recordId}`);
  }
  const fields = await applyCustomizations("service-centre.inquiries.edit", inquiryFormFields);

  return (
    <AppShell topbarTitle="Edit Inquiry">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Edit Inquiry</h1>
        <p className="mt-1 text-xs text-text-muted">{String(record["customerName"] ?? params.recordId)}</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            initialValues={record}
            submitLabel="Save changes"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return updateInquiryAction(params.partnerId, params.recordId, values);
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { solutionsFormFields } from "@/lib/sample-data/solutions";
import { applyCustomizations } from "@/lib/designer/customizations";
import { notFound } from "next/navigation";
import { getBusinessRecord } from "@/lib/businessRecords";
import { updateBusinessRecordAction } from "@/lib/businessRecordActions";

registerPage({
  id: "service-centre.solutions.edit",
  moduleSlug: "service-centre",
  title: "Solutions — Edit",
  path: "/partner/[partnerId]/service-centre/solutions/[recordId]/edit",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "The same config-driven RecordForm pre-populated with an existing solution's sample data, letting a user edit and save changes (demo stub, no persistence yet).",
  sourceFile: "src/app/partner/[partnerId]/service-centre/solutions/[recordId]/edit/page.tsx",
});

export default async function EditSolutionPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const record = await getBusinessRecord(params.partnerId, "service-centre-solutions", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizations("service-centre.solutions.edit", solutionsFormFields);

  return (
    <AppShell topbarTitle="Edit Solution">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Edit Solution</h1>
        <p className="mt-1 text-xs text-text-muted">{String(record["title"])}</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            initialValues={record}
            submitLabel="Save changes"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return updateBusinessRecordAction(params.partnerId, "service-centre-solutions", params.recordId, values, "service-centre/solutions");
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { scBrandFormFields } from "@/lib/sample-data/service-centre-brands";
import { applyCustomizations } from "@/lib/designer/customizations";
import { notFound } from "next/navigation";
import { getBusinessRecord } from "@/lib/businessRecords";
import { updateBusinessRecordAction } from "@/lib/businessRecordActions";

registerPage({
  id: "service-centre.brands.edit",
  moduleSlug: "service-centre",
  title: "Device Brands — Edit",
  path: "/partner/[partnerId]/service-centre/brands/[recordId]/edit",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "The same config-driven RecordForm pre-populated with an existing brand's sample data, letting a user edit and save changes (demo stub, no persistence yet).",
  sourceFile: "src/app/partner/[partnerId]/service-centre/brands/[recordId]/edit/page.tsx",
});

export default async function EditScBrandPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const record = await getBusinessRecord(params.partnerId, "service-centre-brands", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizations("service-centre.brands.edit", scBrandFormFields);

  return (
    <AppShell topbarTitle="Edit Brand">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Edit Brand</h1>
        <p className="mt-1 text-xs text-text-muted">{String(record["name"])}</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            initialValues={record}
            submitLabel="Save changes"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return updateBusinessRecordAction(params.partnerId, "service-centre-brands", params.recordId, values, "service-centre/brands");
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

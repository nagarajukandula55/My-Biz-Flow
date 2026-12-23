import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { bomFormFields, POS_BARCODE_FIELD_KEYS } from "@/lib/sample-data/bom";
import { getVisibleModuleSlugs } from "@/lib/designer/entitlements";
import { getPageTierAccess } from "@/lib/tenant";
import { applyCustomizations } from "@/lib/designer/customizations";
import { notFound } from "next/navigation";
import { getBusinessRecord } from "@/lib/businessRecords";
import { updateBusinessRecordAction } from "@/lib/businessRecordActions";

registerPage({
  id: "inventory.bom.edit",
  moduleSlug: "inventory",
  title: "Material Catalog (BOM) — Edit",
  path: "/partner/[partnerId]/inventory/bom/[recordId]/edit",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "The same config-driven RecordForm pre-populated with an existing material catalog entry's sample data, letting a user edit and save changes (demo stub, no persistence yet).",
  sourceFile: "src/app/partner/[partnerId]/inventory/bom/[recordId]/edit/page.tsx",
});

export default async function EditBomPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const record = await getBusinessRecord(params.partnerId, "inventory-bom", params.recordId);
  if (!record) notFound();
  const hasPos = (await getVisibleModuleSlugs(params.partnerId)).includes("pos");
  const barcodeFeatureEnabled = hasPos && (await getPageTierAccess(params.partnerId, "inventory.barcodes")).allowed;
  const fields = (await applyCustomizations("inventory.bom.edit", bomFormFields)).filter((field) => barcodeFeatureEnabled || !POS_BARCODE_FIELD_KEYS.has(field.key));

  return (
    <AppShell topbarTitle="Edit Material — Material Catalog (BOM)">
      <div>
        <h1 className="font-display text-xl font-bold text-text">Edit Material</h1>
        <p className="mt-1 text-xs text-text-muted">{String(record["id"])}</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            initialValues={record}
            submitLabel="Save changes"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return updateBusinessRecordAction(params.partnerId, "inventory-bom", params.recordId, values, "inventory/bom");
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { gstItcFormFields } from "@/lib/sample-data/accounting-gst-itc";
import { applyCustomizations } from "@/lib/designer/customizations";
import { createBusinessRecordAction } from "@/lib/businessRecordActions";

registerPage({
  id: "accounting-gst.itc.create",
  moduleSlug: "accounting-gst",
  title: "GST — ITC Register — Create",
  path: "/partner/[partnerId]/accounting-gst/itc/new",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "A config-driven creation form for a new ITC entry, built via the shared RecordForm component. Real persistence — writes to the BusinessRecord table.",
  sourceFile: "src/app/partner/[partnerId]/accounting-gst/itc/new/page.tsx",
});

export default async function NewGstItcPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const tierGate = await renderTierGate(params.partnerId, "accounting-gst.itc.create", "ITC Register");
  if (tierGate) return <AppShell topbarTitle="ITC Register">{tierGate}</AppShell>;
  const fields = await applyCustomizations("accounting-gst.itc.create", gstItcFormFields);

  return (
    <AppShell topbarTitle="New ITC Entry — GST">
      <div>
        <h1 className="font-display text-xl font-bold text-text">New ITC Entry</h1>
        <p className="mt-1 text-xs text-text-muted">Record an Input Tax Credit entry from a partner bill.</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            submitLabel="Record Entry"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return createBusinessRecordAction(params.partnerId, "accounting-gst-itc", values, "accounting-gst/itc");
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { scFaultCodeFormFields } from "@/lib/sample-data/service-centre-fault-codes";
import { applyCustomizations } from "@/lib/designer/customizations";
import { createBusinessRecordAction } from "@/lib/businessRecordActions";

registerPage({
  id: "service-centre.fault-codes.create",
  moduleSlug: "service-centre",
  title: "Fault Codes — Create",
  path: "/partner/[partnerId]/service-centre/fault-codes/new",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "A config-driven creation form for a new fault code entry, built via the shared RecordForm component.",
  sourceFile: "src/app/partner/[partnerId]/service-centre/fault-codes/new/page.tsx",
});

export default async function NewScFaultCodePage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const tierGate = await renderTierGate(params.partnerId, "service-centre.fault-codes.create", "Fault Codes");
  if (tierGate) return <AppShell topbarTitle={"New Fault Code"}>{tierGate}</AppShell>;

  const fields = await applyCustomizations("service-centre.fault-codes.create", scFaultCodeFormFields);

  return (
    <AppShell topbarTitle="New Fault Code">
      <div>
        <h1 className="font-display text-xl font-bold text-text">New Fault Code</h1>
        <p className="mt-1 text-xs text-text-muted">Create a new fault code entry.</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            submitLabel="Create Fault Code"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return createBusinessRecordAction(params.partnerId, "service-centre-fault-codes", values, "service-centre/fault-codes");
            }}
          />
        </div>
      </div>
    </AppShell>
  );
}

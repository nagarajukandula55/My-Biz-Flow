import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import { RecordForm } from "@/components/RecordForm";
import { notFound } from "next/navigation";
import { loyaltyRewardsFormFields } from "@/lib/sample-data/loyalty-rewards";
import { applyCustomizations } from "@/lib/designer/customizations";
import { getLoyaltyMember } from "@/lib/loyaltyRewards";
import { updateLoyaltyMemberAction } from "../../actions";

registerPage({
  id: "loyalty-rewards.edit",
  moduleSlug: "loyalty-rewards",
  title: "Loyalty & Rewards — Edit",
  path: "/partner/[partnerId]/loyalty-rewards/[recordId]/edit",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "The same config-driven RecordForm pre-populated with an existing LoyaltyMember's real Prisma-backed data, letting a user edit and save profile fields (points balance is not editable here — see the Earn/Redeem actions on the detail page).",
  sourceFile: "src/app/partner/[partnerId]/loyalty-rewards/[recordId]/edit/page.tsx",
});

export default async function EditLoyaltyRewardsPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const mod = await getModule("loyalty-rewards");
  const record = await getLoyaltyMember(params.partnerId, params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizations("loyalty-rewards.edit", loyaltyRewardsFormFields);

  return (
    <AppShell topbarTitle={`Edit Member — ${mod?.label ?? "Loyalty & Rewards"}`}>
      <div>
        <h1 className="font-display text-2xl font-bold text-text">Edit Member</h1>
        <p className="mt-1 text-sm text-text-muted">{String(record["id"])}</p>
        <div className="mt-6">
          <RecordForm
            fields={fields}
            initialValues={record}
            submitLabel="Save changes"
            action={updateLoyaltyMemberAction.bind(null, params.partnerId, params.recordId)}
          />
        </div>
      </div>
    </AppShell>
  );
}

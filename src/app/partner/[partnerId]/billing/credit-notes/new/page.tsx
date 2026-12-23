import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import { CreditNoteForm } from "@/components/CreditNoteForm";
import { createBusinessRecordAction } from "@/lib/businessRecordActions";
import { listBusinessRecords } from "@/lib/businessRecords";
import { getLineItemCatalogOptions } from "@/lib/lineItemCatalog";

registerPage({
  id: "billing.credit-notes.create",
  moduleSlug: "billing",
  title: "Billing — Credit/Debit Notes — Create",
  path: "/partner/[partnerId]/billing/credit-notes/new",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [
    { key: "form-fields", label: "Form fields" },
    { key: "validation-rules", label: "Validation rules" },
    { key: "default-values", label: "Default values" },
  ],
  explanation: "A dedicated Credit Note / Debit Note creation form with a repeating, live-computed line-items table (see LineItemsEditor), mirroring Billing's invoice form. Real persistence — writes to the BusinessRecord table.",
  sourceFile: "src/app/partner/[partnerId]/billing/credit-notes/new/page.tsx",
});

export default async function NewCreditNotePage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const tierGate = await renderTierGate(params.partnerId, "billing.credit-notes.create", "Credit & Debit Notes");
  if (tierGate) return <AppShell topbarTitle={"New Credit Note"}>{tierGate}</AppShell>;

  const [contacts, itemOptions, invoices] = await Promise.all([
    listBusinessRecords(params.partnerId, "billing-contacts"),
    getLineItemCatalogOptions(params.partnerId),
    listBusinessRecords(params.partnerId, "billing"),
  ]);
  const contactOptions = contacts.map((c) => ({ id: String(c["id"]), label: String(c["name"] ?? c["id"]), gstin: c["gstin"] ? String(c["gstin"]) : undefined }));
  const invoiceOptions = invoices.map((inv) => String(inv["id"]));

  return (
    <AppShell topbarTitle="New Credit/Debit Note — Billing">
      <div>
        <h1 className="font-display text-2xl font-bold text-text">New Credit / Debit Note</h1>
        <p className="mt-1 text-sm text-text-muted">Issue a note adjusting a contact's balance.</p>
        <div className="mt-6">
          <CreditNoteForm
            submitLabel="Create Note"
            action={async (values: Record<string, unknown>) => {
              "use server";
              return createBusinessRecordAction(params.partnerId, "billing-credit-notes", values, "billing/credit-notes");
            }}
            contactOptions={contactOptions}
            itemOptions={itemOptions}
            invoiceOptions={invoiceOptions}
          />
        </div>
      </div>
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { CreditNotesClientTable } from "./CreditNotesClientTable";
import { applyCustomizations } from "@/lib/designer/customizations";
import { creditNoteColumns } from "@/lib/sample-data/billing-credit-notes";
import { listBusinessRecordsPaginated } from "@/lib/businessRecords";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "billing.credit-notes.list",
  moduleSlug: "billing",
  title: "Billing — Credit/Debit Notes",
  path: "/partner/[partnerId]/billing/credit-notes",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
  ],
  explanation: "Lists every Credit Note / Debit Note issued against a Billing contact, with a \"+ New\" action and row-click navigation into the record's detail view.",
  sourceFile: "src/app/partner/[partnerId]/billing/credit-notes/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function CreditNotesPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const tierGate = await renderTierGate(params.partnerId, "billing.credit-notes.list", "Credit & Debit Notes");
  if (tierGate) return <AppShell topbarTitle={"Credit & Debit Notes"}>{tierGate}</AppShell>;

  const columns = await applyCustomizations("billing.credit-notes.list", creditNoteColumns);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { rows, total, totalPages, pageSize } = await listBusinessRecordsPaginated(params.partnerId, "billing-credit-notes", { page });

  return (
    <AppShell
      topbarTitle="Credit / Debit Notes"
      topbarActions={
        <Link href={`/partner/${params.partnerId}/billing/credit-notes/new`} className="btn-accent">
          + New Note
        </Link>
      }
    >
      <div>
        <div className="mt-2">
          <CreditNotesClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
        </div>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          buildHref={(p) => buildPageQueryString(searchParams, { page: String(p) })}
        />
      </div>
    </AppShell>
  );
}

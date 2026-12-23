import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { QuotationsClientTable } from "./QuotationsClientTable";
import { applyCustomizations } from "@/lib/designer/customizations";
import { quotationColumns } from "@/lib/sample-data/billing-sales-documents";
import { listBusinessRecordsPaginated } from "@/lib/businessRecords";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "billing.quotations.list",
  moduleSlug: "billing",
  title: "Billing — Quotations",
  path: "/partner/[partnerId]/billing/quotations",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
  ],
  explanation: "Lists every Quotation — a price quote sent to a contact before any invoice is raised — with a \"+ New\" action and row-click navigation into the record's detail view.",
  sourceFile: "src/app/partner/[partnerId]/billing/quotations/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function QuotationsPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const tierGate = await renderTierGate(params.partnerId, "billing.quotations.list", "Quotations");
  if (tierGate) return <AppShell topbarTitle={"Quotations"}>{tierGate}</AppShell>;

  const columns = await applyCustomizations("billing.quotations.list", quotationColumns);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { rows, total, totalPages, pageSize } = await listBusinessRecordsPaginated(params.partnerId, "billing-quotations", { page });

  return (
    <AppShell
      topbarTitle="Quotations"
      topbarActions={
        <Link href={`/partner/${params.partnerId}/billing/quotations/new`} className="btn-accent">
          + New Quotation
        </Link>
      }
    >
      <div>
        <div className="mt-2">
          <QuotationsClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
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

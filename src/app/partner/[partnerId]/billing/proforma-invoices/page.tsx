import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { ProformaInvoicesClientTable } from "./ProformaInvoicesClientTable";
import { applyCustomizations } from "@/lib/designer/customizations";
import { proformaInvoiceColumns } from "@/lib/sample-data/billing-sales-documents";
import { listBusinessRecordsPaginated } from "@/lib/businessRecords";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "billing.proforma-invoices.list",
  moduleSlug: "billing",
  title: "Billing — Proforma Invoices",
  path: "/partner/[partnerId]/billing/proforma-invoices",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
  ],
  explanation: "Lists every Proforma Invoice — a non-binding pre-invoice issued ahead of the real tax invoice — with a \"+ New\" action and row-click navigation into the record's detail view.",
  sourceFile: "src/app/partner/[partnerId]/billing/proforma-invoices/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function ProformaInvoicesPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const tierGate = await renderTierGate(params.partnerId, "billing.proforma-invoices.list", "Proforma Invoices");
  if (tierGate) return <AppShell topbarTitle={"Proforma Invoices"}>{tierGate}</AppShell>;

  const columns = await applyCustomizations("billing.proforma-invoices.list", proformaInvoiceColumns);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { rows, total, totalPages, pageSize } = await listBusinessRecordsPaginated(params.partnerId, "billing-proforma-invoices", { page });

  return (
    <AppShell
      topbarTitle="Proforma Invoices"
      topbarActions={
        <Link href={`/partner/${params.partnerId}/billing/proforma-invoices/new`} className="btn-accent">
          + New Proforma Invoice
        </Link>
      }
    >
      <div>
        <div className="mt-2">
          <ProformaInvoicesClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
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

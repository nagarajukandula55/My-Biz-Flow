import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { StockTakeClientTable } from "./StockTakeClientTable";
import { StockTakeNewButton } from "./StockTakeNewButton";
import { BulkUploadButton } from "@/components/BulkUploadButton";
import { RecordCsvExportButton } from "@/components/RecordCsvExportButton";
import { bulkImportStockTakeAction } from "./actions";
import { applyCustomizations } from "@/lib/designer/customizations";
import { stockTakeColumns, getStockTakeFormFields, getStockTakeCsvFields, getStockTakeMaterialOptions } from "@/lib/sample-data/warehouse";
import { listBusinessRecords, listBusinessRecordsPaginated } from "@/lib/businessRecords";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "inventory.stock-take.list",
  moduleSlug: "inventory",
  title: "Stock Take — List",
  path: "/partner/[partnerId]/inventory/stock-take",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
  ],
  explanation:
    "Lists every physical stock count, with a \"+ New\" action to log one and its variance against the system's expected quantity. Material Type (Good/Defective) is counted and reconciled as two separate buckets — this is the one manual path allowed to correct a Defective count, since it's a genuine physical recount with its own audit trail (expected/counted/variance/counted by/date), not a free-form quantity override.",
  sourceFile: "src/app/partner/[partnerId]/inventory/stock-take/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function StockTakePage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const columns = await applyCustomizations("inventory.stock-take.list", stockTakeColumns);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const [allRows, { rows, total, totalPages, pageSize }] = await Promise.all([
    listBusinessRecords(params.partnerId, "inventory-stock-take"),
    listBusinessRecordsPaginated(params.partnerId, "inventory-stock-take", { page }),
  ]);
  const formFields = await getStockTakeFormFields(params.partnerId);
  const csvFields = await getStockTakeCsvFields(params.partnerId);
  const materialOptions = await getStockTakeMaterialOptions(params.partnerId);

  return (
    <AppShell
      topbarTitle="Stock Take"
      topbarActions={
        <div className="flex items-center gap-3">
          <BulkUploadButton
            title="Bulk Upload Stock Take"
            columns={csvFields.map((f) => f.key)}
            requiredColumnsNote="Material, Warehouse, Material Type (Good/Defective), Expected Qty and Counted Qty are required per row. Variance is computed automatically. Every imported row starts Pending — it still needs the OTP-gated Reconcile action before it touches real Stock."
            sampleRow={["USB-C Charging Port Flex Cable", "Central Warehouse — Bengaluru", "Good", "50", "48", "", "", "2026-09-19", "Store Manager", "Short by 2 on physical count"]}
            templateFilename="stock-take-template.csv"
            importAction={bulkImportStockTakeAction.bind(null, params.partnerId)}
          />
          <StockTakeNewButton partnerId={params.partnerId} fields={formFields} materialOptions={materialOptions} />
          <RecordCsvExportButton
            columns={columns.map((c) => ({ key: c.key, type: c.type === "date" ? "date" : c.type === "datetime" ? "datetime" : undefined }))}
            rows={allRows}
            filename={`stock-takes-${params.partnerId}-${new Date().toISOString().slice(0, 10)}.csv`}
          />
        </div>
      }
    >
      <div>
        <div className="mt-2">
          <StockTakeClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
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

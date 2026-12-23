import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { getStockDetailFields, getStockTimeline, stockRelated, stockColumns } from "@/lib/sample-data/warehouse";
import { applyCustomizationsToDetailFields } from "@/lib/designer/customizations";
import { getBusinessRecord } from "@/lib/businessRecords";

registerPage({
  id: "inventory.stock.detail",
  moduleSlug: "inventory",
  title: "Inventory (Stock) — Detail",
  path: "/partner/[partnerId]/inventory/stock/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
    { key: "timeline", label: "Activity timeline" },
  ],
  explanation: "Read-only detail view of a single per-warehouse stock ledger entry, rendered via the shared RecordDetail component.",
  sourceFile: "src/app/partner/[partnerId]/inventory/stock/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function StockDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const record = await getBusinessRecord(params.partnerId, "inventory-stock", params.recordId);
  if (!record) notFound();
  const fields = await applyCustomizationsToDetailFields("inventory.stock.detail", getStockDetailFields(record), stockColumns);
  const timeline = getStockTimeline();
  // Material Code is the lead identifier for a Stock row, not the internal
  // Stock ID (see getStockDetailFields's doc comment) — same reasoning as
  // every CSV export/list column lead.
  const recordLabel = String(record["materialId"] ?? record["id"] ?? params.recordId);

  return (
    <AppShell topbarTitle="Inventory (Stock)">
      <div>
        <RecordDetail
          fields={fields}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={stockRelated}
          headerSlot={
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                <p className="mt-1 text-xs text-text-muted">Stock Entry detail</p>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/partner/${params.partnerId}/inventory/stock`} className="btn-outline">
                  &larr; Back
                </Link>
              </div>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}

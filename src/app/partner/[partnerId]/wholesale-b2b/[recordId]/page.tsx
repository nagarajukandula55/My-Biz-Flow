import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import { getWholesaleB2bDetailFields, wholesaleB2bRelated } from "@/lib/sample-data/wholesale-b2b";
import { WholesaleOrderActions } from "./WholesaleOrderActions";
import { customerOutstandingBalance, getWholesaleOrder, listWholesaleProducts, orderToRow, paiseToRupees } from "@/lib/wholesaleData";
import { getWarehouseOptionsForPartner } from "@/lib/sample-data/warehouse";

registerPage({
  id: "wholesale-b2b.detail",
  moduleSlug: "wholesale-b2b",
  title: "Wholesale / Distributor B2B — Detail",
  path: "/partner/[partnerId]/wholesale-b2b/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "field-grid", label: "Detail field grid" },
  ],
  explanation: "Read-only detail view of a single WholesaleOrder, rendered via the shared RecordDetail component (field grid), plus a Line Items & Pricing panel showing the base vs. tier-discounted price per line, the customer's live outstanding balance against their credit limit, and status-advance/cancel actions enforcing the fixed order lifecycle.",
  sourceFile: "src/app/partner/[partnerId]/wholesale-b2b/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function WholesaleB2bDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const mod = await getModule("wholesale-b2b");
  const order = await getWholesaleOrder(params.partnerId, params.recordId);
  if (!order) notFound();

  const row = orderToRow(order);
  const fields = getWholesaleB2bDetailFields(row);
  const recordLabel = order.orderNumber;

  const [outstandingExcludingThis, warehouses, products] = await Promise.all([
    customerOutstandingBalance(params.partnerId, order.customerId, order.id),
    getWarehouseOptionsForPartner(params.partnerId),
    listWholesaleProducts(params.partnerId),
  ]);
  const outstandingIncludingThis =
    order.status !== "Cancelled"
      ? outstandingExcludingThis + Math.max(0, order.totalAmount - order.paidAmount)
      : outstandingExcludingThis;

  const customer = await (await import("@/lib/prisma")).prisma.wholesaleCustomer.findUnique({ where: { id: order.customerId } });
  const productsById = new Map(products.map((product) => [product.id, product]));

  return (
    <AppShell topbarTitle={mod?.label ?? "Wholesale / Distributor B2B"}>
      <div>
        <WholesaleOrderActions
          partnerId={params.partnerId}
          orderId={order.id}
          status={order.status}
          priceTierName={order.priceTierName}
          discountPercent={order.discountPercent}
          totalAmount={paiseToRupees(order.totalAmount)}
          subtotalAmount={paiseToRupees(order.subtotalAmount)}
          taxAmount={paiseToRupees(order.taxAmount)}
          paidAmount={paiseToRupees(order.paidAmount)}
          creditLimit={paiseToRupees(customer?.creditLimit ?? 0)}
          outstandingBalance={paiseToRupees(outstandingIncludingThis)}
          warehouseId={order.warehouseId}
          warehouseName={order.warehouseName}
          warehouses={warehouses}
          lines={order.lines.map((line) => ({ ...line, unitPrice: paiseToRupees(line.unitPrice), serialized: line.productId ? Boolean(productsById.get(line.productId)?.serialized) : false }))}
          payments={order.payments.map((payment) => ({ id: payment.id, amount: paiseToRupees(payment.amount), method: payment.method, reference: payment.reference, receivedAt: payment.receivedAt.toISOString() }))}
          events={order.events.map((entry) => ({ ...entry, details: undefined, createdAt: entry.createdAt.toISOString() }))}
        />

        <div className="mt-8">
          <RecordDetail
            fields={fields}
            recordLabel={recordLabel}
            searchParams={searchParams}
            related={wholesaleB2bRelated}
            headerSlot={
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="font-display text-xl font-bold text-text">{recordLabel}</h1>
                  <p className="mt-1 text-xs text-text-muted">Order detail</p>
                </div>
                <div className="flex items-center gap-3">
                  <a href={`/api/partner/${params.partnerId}/wholesale-b2b/${params.recordId}/edi`} className="btn-outline">Export handoff JSON</a>
                  <Link href={`/partner/${params.partnerId}/wholesale-b2b`} className="btn-outline">
                    &larr; Back
                  </Link>
                </div>
              </div>
            }
          />
        </div>
      </div>
    </AppShell>
  );
}

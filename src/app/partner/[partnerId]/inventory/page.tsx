import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { Boxes, Warehouse, ClipboardList, SlidersHorizontal, ArrowLeftRight, ClipboardCheck, Undo2, PackageCheck, TrendingDown, LineChart, Barcode } from "lucide-react";
import { listBusinessRecords } from "@/lib/businessRecords";
import { getVisibleModuleSlugs } from "@/lib/designer/entitlements";

registerPage({
  id: "inventory.hub",
  moduleSlug: "inventory",
  title: "Inventory — Hub",
  path: "/partner/[partnerId]/inventory",
  kind: "dashboard",
  superAdminOnly: false,
  customizableRegions: [],
  explanation:
    "Landing page for the Inventory / Warehouse module — links out to the Material Catalog (BOM), Warehouses, per-warehouse Stock, Stock Adjustments, Return Orders, and Part Orders, since this module is a hub of related sections rather than one flat record list (see CLAUDE.md's 2026-08-08 Service Centre/POS scoping notes).",
  sourceFile: "src/app/partner/[partnerId]/inventory/page.tsx",
});

const SECTIONS = [
  { href: "barcodes", icon: Barcode, label: "Barcode & Labels", description: "Your barcode series, label fields, price display and print dimensions.", moduleSlug: "inventory-bom" },
  {
    href: "bom",
    icon: Boxes,
    label: "Material Catalog (BOM)",
    description: "Flat item master — spares, consumables, and finished-goods products, shared across POS and Service Centre.",
    moduleSlug: "inventory-bom",
  },
  {
    href: "warehouses",
    icon: Warehouse,
    label: "Warehouses",
    description: "Central / Regional / Local warehouse master data.",
    moduleSlug: "inventory-warehouses",
  },
  {
    href: "stock",
    icon: ClipboardList,
    label: "Inventory (Stock)",
    description: "Per-warehouse stock ledger — quantity on hand, reserved, available, reorder level.",
    moduleSlug: "inventory-stock",
  },
  {
    href: "stock-adjustments",
    icon: SlidersHorizontal,
    label: "Stock Adjustments",
    description: "Manual increase/decrease log — damaged, lost, recount, initial stock.",
    moduleSlug: "inventory-stock-adjustments",
  },
  {
    href: "stock-transfers",
    icon: ArrowLeftRight,
    label: "Stock Transfers",
    description: "Move material between two of this partner's own warehouses.",
    moduleSlug: "inventory-stock-transfers",
  },
  {
    href: "stock-take",
    icon: ClipboardCheck,
    label: "Stock Take",
    description: "Physical count reconciled against the system's expected quantity, per material/warehouse.",
    moduleSlug: "inventory-stock-take",
  },
  {
    href: "return-orders",
    icon: Undo2,
    label: "Return Orders",
    description: "Defective/good material sent back from a Service Centre location to its mapped warehouse.",
    moduleSlug: "inventory-return-orders",
  },
  {
    href: "part-orders",
    icon: PackageCheck,
    label: "Part Orders",
    description: "Warehouse dispatching replacement material back to a Service Centre location.",
    moduleSlug: "inventory-part-orders",
  },
  {
    href: "consumption",
    icon: TrendingDown,
    label: "Parts Consumption",
    description: "Real usage history from closed workorders — Good units pulled from stock and the Defective units they generated.",
    moduleSlug: "inventory-consumption",
  },
  {
    href: "part-planning",
    icon: LineChart,
    label: "Part Planning",
    description: "Reorder forecast over a partner-configurable window — days-of-stock-left and suggested pre-order quantities.",
    moduleSlug: "inventory-consumption",
  },
  {
    href: "ageing",
    icon: TrendingDown,
    label: "Material Ageing",
    description: "How long stock has sat since it was last replenished, flagged against a threshold you set.",
    moduleSlug: "inventory-stock",
  },
];

export const dynamic = "force-dynamic";

export default async function InventoryHubPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const mod = await getModule("inventory");
  // Inventory is shared with Service Centre, but retail barcode generation is
  // intentionally a POS-only Pro feature. Do not advertise a route that this
  // partner cannot use (the sidebar applies the same rule).
  const hasPos = (await getVisibleModuleSlugs(params.partnerId)).includes("pos");
  const visibleSections = hasPos ? SECTIONS : SECTIONS.filter((section) => section.href !== "barcodes");
  const counts = await Promise.all(
    visibleSections.map(async (s) => [s.href, (await listBusinessRecords(params.partnerId, s.moduleSlug)).length] as const)
  );
  const countByHref = new Map(counts);

  return (
    <AppShell topbarTitle={mod?.label ?? "Inventory / Warehouse"}>
      <div>
        <p className="text-sm text-text-muted">{mod?.description}</p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSections.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.href}
                href={`/partner/${params.partnerId}/inventory/${s.href}`}
                className="flex flex-col gap-2 rounded-lg border border-border bg-bg-raised p-5 transition-colors hover:border-accent"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-accent" strokeWidth={2} />
                  <span className="rounded-full bg-bg-sunken px-2 py-0.5 text-xs font-semibold text-text-muted">
                    {countByHref.get(s.href) ?? 0}
                  </span>
                </div>
                <div className="font-display text-sm font-bold text-text">{s.label}</div>
                <p className="text-xs text-text-muted">{s.description}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

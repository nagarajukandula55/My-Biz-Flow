import { AppShell } from "@/components/AppShell";
import Link from "@/components/NoPrefetchLink";
import { notFound } from "next/navigation";
import { registerPage } from "@/lib/designer/registry";
import { getBomOptionsForPartner } from "@/lib/sample-data/bom";
import { getBom } from "@/lib/manufacturing";
import { updateBomAction } from "../../actions";
import { BomForm } from "../BomForm";
import type { MaterialLineItem } from "@/components/MaterialLineItemsTable";

registerPage({
  id: "manufacturing.bom.detail",
  moduleSlug: "manufacturing",
  title: "Manufacturing — Bill of Materials Detail",
  path: "/partner/[partnerId]/manufacturing/bom/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [],
  explanation: "Edits an existing BillOfMaterial and its BomLines — saving replaces the line set wholesale (delete + recreate) and bumps the BOM's version.",
  sourceFile: "src/app/partner/[partnerId]/manufacturing/bom/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function BomDetailPage({ params: requestParams }: { params: Promise<{ partnerId: string; recordId: string }> }) {
  const params = await requestParams;

  const bom = await getBom(params.partnerId, params.recordId);
  if (!bom) notFound();
  const materialOptions = await getBomOptionsForPartner(params.partnerId);

  const initialLines: MaterialLineItem[] = bom.lines.map((l) => ({
    // MaterialLineItemsTable's InlineTypeahead matches/stores the combined
    // "CODE — Description" label (see materialOptions from
    // getBomOptionsForPartner), not the bare materialLabel — passing just
    // l.materialLabel here left existing rows unmatched on the edit screen
    // and, worse, caused BomForm's submit (which derives materialId by
    // splitting on " — ") to save the description text as the materialId,
    // silently swapping a saved line's real material code for its label
    // text and breaking stock lookups on production completion.
    materialId: `${l.materialId} — ${l.materialLabel}`,
    quantity: l.quantity,
    unitPrice: l.unitCost / 100,
  }));

  return (
    <AppShell topbarTitle="Edit Bill of Materials">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-text">{bom.productName}</h1>
            <p className="mt-1 text-sm text-text-muted">{bom.id} · v{bom.version}</p>
          </div>
          <Link href={`/partner/${params.partnerId}/manufacturing/bom`} className="btn-outline">
            &larr; Back
          </Link>
        </div>
        <div className="mt-6">
          <BomForm
            materialOptions={materialOptions}
            initialValues={{ productName: bom.productName, productCode: bom.productCode ?? "", isActive: bom.isActive }}
            initialLines={initialLines}
            submitLabel="Save changes"
            action={updateBomAction.bind(null, params.partnerId, params.recordId)}
          />
        </div>
      </div>
    </AppShell>
  );
}

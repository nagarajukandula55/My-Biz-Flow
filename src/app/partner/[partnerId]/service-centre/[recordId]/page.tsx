import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import { notFound } from "next/navigation";
import { RecordDetail } from "@/components/RecordDetail";
import {
  getServiceCentreTimeline,
  serviceCentreRelated,
  extractLifecycleFromRecord,
  isUnderWarranty,
} from "@/lib/sample-data/service-centre";
import { getBusinessRecord, listBusinessRecords } from "@/lib/businessRecords";
import { getPartner } from "@/lib/partnerData";
import { activeStaffNames } from "@/lib/sample-data/service-centre-staff-names";
import { WorkorderLifecycle } from "./WorkorderLifecycle";
import { getPageTierAccess } from "@/lib/tenant";
import { isCustomerDataUnlocked } from "@/lib/customerDataAccess";
import {
  createServiceCentreBrandInlineAction,
  createServiceCentreModelInlineAction,
  createServiceCentreBomMaterialInlineAction,
  createServiceCentreSolutionInlineAction,
  createServiceCentreStaffNameInlineAction,
} from "@/lib/serviceCentreCatalogActions";
import { getAvailabilityByMaterial } from "@/lib/inventoryStock";
import { createPnaEntryAction } from "./safeActions";
import { isActiveMaterial } from "@/lib/materialStatus";

registerPage({
  id: "service-centre.detail",
  moduleSlug: "service-centre",
  title: "Service Centre — Detail",
  path: "/partner/[partnerId]/service-centre/[recordId]",
  kind: "detail",
  superAdminOnly: false,
  customizableRegions: [
    { key: "timeline", label: "Activity timeline" },
    { key: "related-records", label: "Related records rail" },
  ],
  explanation: "Read-only detail view of a single workorder, rendered via the shared RecordDetail component (activity timeline + related records rail only — the old field-grid section was removed as pure duplication of AN-CRM's real job-sheet page), with Delete in the header. The WorkorderLifecycle panel above it carries the real domain logic: Brand/Model selection against this partner's own live catalogs, an estimate-approval feature (Mark Estimate Approved) that does NOT gate stage progression (matching AN-CRM — Proceed for Repair works unconditionally), a Hold (Parts Pending) side-state distinct from Cancelled, and real Billing-invoice creation on Close.",
  sourceFile: "src/app/partner/[partnerId]/service-centre/[recordId]/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function ServiceCentreDetailPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string; recordId: string }>;
  searchParams?: Promise<{ created?: string; updated?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const mod = await getModule("service-centre");
  const record = await getBusinessRecord(params.partnerId, "service-centre", params.recordId);
  if (!record) notFound();
  const timeline = getServiceCentreTimeline(record);
  const recordLabel = String(record["id"] ?? params.recordId);
  const lifecycle = extractLifecycleFromRecord(record);
  // These are independent read-only inputs to the workorder panel. Loading
  // them together avoids serial database round trips on every detail visit.
  const [bomRecords, solutionRecords, partner, customerDataUnlocked, availabilityEntries, brandRecords, modelRecords, staffNameRecords] = await Promise.all([
    listBusinessRecords(params.partnerId, "inventory-bom"),
    listBusinessRecords(params.partnerId, "service-centre-solutions"),
    getPartner(params.partnerId),
    isCustomerDataUnlocked(params.partnerId),
    getAvailabilityByMaterial(params.partnerId),
    listBusinessRecords(params.partnerId, "service-centre-brands"),
    listBusinessRecords(params.partnerId, "service-centre-models"),
    listBusinessRecords(params.partnerId, "service-centre-staff-names"),
  ]);
  const bomMaterials = bomRecords
    .filter((r) => isActiveMaterial(r))
    .map((r) => ({
      id: String(r["id"]),
      label: `${r["id"]} — ${r["description"] ?? ""}`,
      serialized: Boolean(r["serialized"]),
      // Real catalog price/tax, stamped onto a part line when it's added so
      // the quantity entered on the line actually prices out.
      rate: typeof r["rate"] === "number" ? r["rate"] : undefined,
      taxPercent: typeof r["taxPercent"] === "number" ? r["taxPercent"] : undefined,
    }));
  const activeSolutions = solutionRecords.filter((r) => r["status"] === "Active");
  const solutionOptions = activeSolutions.map((r) => ({ value: String(r["id"]), label: String(r["title"] ?? r["id"]) }));
  const materialAvailability = Object.fromEntries(availabilityEntries);

  const brandOptions = brandRecords
    .filter((r) => r["status"] === "Active")
    .map((r) => ({ value: String(r["id"]), label: String(r["name"] ?? r["id"]) }));

  const modelOptions = modelRecords
    .filter((r) => r["status"] === "Active")
    .map((r) => ({ value: String(r["id"]), label: `${r["name"] ?? r["id"]} (${r["brandName"] ?? "—"})` }));

  // Suggestion list for the two mandatory who-did-this name fields captured
  // at handover (Engineer / Serviced By, Collected By). These are NAMES, not
  // accounts and not an assignment: a workorder is never allocated to
  // anybody in this app. A Starter partner has no roster, so this is empty
  // and both fields render as plain free text.
  const staffNameOptions = activeStaffNames(staffNameRecords);

  // Same tier check as the New Workorder form's inline "+ Add new" — Brand
  // and Model catalogs are Pro+, so the button on this repair page must not
  // even render for a Starter partner (server-checked, not just hidden).
  // BOM materials are Pro+ gated exactly the same way — the "+ Add New
  // Part to BOM" quick-add modal must not even render for a Starter
  // partner, matching the standalone /inventory/bom/new page's own gate.
  const [brandsTier, modelsTier, bomTier, staffNamesTier] = await Promise.all([
    getPageTierAccess(params.partnerId, "service-centre.brands.create"),
    getPageTierAccess(params.partnerId, "service-centre.models.create"),
    getPageTierAccess(params.partnerId, "inventory.bom.create"),
    getPageTierAccess(params.partnerId, "service-centre.staff-names.create"),
  ]);

  return (
    <AppShell topbarTitle={mod?.label ?? "Manage SC"}>
      <div>
        {/* workorderId is params.recordId — the BusinessRecord recordKey,
            which is the exact value every action in ./actions.ts passes to
            getBusinessRecord(). This previously passed record["id"], a
            display label that happens to coincide with the key today but
            isn't the lookup key itself; binding the real route param
            removes any chance of a lifecycle button targeting a key that
            doesn't exist and silently doing nothing. */}
        <WorkorderLifecycle
          partnerId={params.partnerId}
          workorderId={params.recordId}
          recordLabel={recordLabel}
          customerName={typeof record["customer"] === "string" ? (record["customer"] as string) : undefined}
          customerPhone={typeof record["customerPhone"] === "string" ? (record["customerPhone"] as string) : undefined}
          customerAlternatePhone={typeof record["customerAlternatePhone"] === "string" ? (record["customerAlternatePhone"] as string) : undefined}
          imeiOrSerialNumber={typeof record["imeiOrSerialNumber"] === "string" ? (record["imeiOrSerialNumber"] as string) : undefined}
          faultDescription={typeof record["faultDescription"] === "string" ? (record["faultDescription"] as string) : undefined}
          loggedBy={typeof record["loggedBy"] === "string" ? (record["loggedBy"] as string) : undefined}
          remark={typeof record["remark"] === "string" ? (record["remark"] as string) : undefined}
          engineerRemark={typeof record["engineerRemark"] === "string" ? (record["engineerRemark"] as string) : undefined}
          solutionId={typeof record["solutionId"] === "string" ? (record["solutionId"] as string) : undefined}
          solutionLabel={typeof record["solutionLabel"] === "string" ? (record["solutionLabel"] as string) : undefined}
          initialStage={lifecycle.stage}
          initialPartLines={lifecycle.partLines}
          initialServiceLines={lifecycle.serviceLines}
          initialHandoverNotes={lifecycle.handoverNotes}
          brandId={lifecycle.brandId}
          brandName={lifecycle.brandName}
          modelId={lifecycle.modelId}
          modelName={lifecycle.modelName}
          engineerName={lifecycle.engineerName}
          collectedByName={lifecycle.collectedByName}
          paymentMode={lifecycle.paymentMode}
          initialAdvancePayments={Array.isArray(record["advancePayments"])
            ? record["advancePayments"].flatMap((value) => {
                if (!value || typeof value !== "object") return [];
                const item = value as Record<string, unknown>;
                const amount = Number(item.amount);
                return Number.isFinite(amount) && amount > 0
                  ? [{ id: String(item.id ?? ""), amount, mode: String(item.mode ?? "Cash"), reference: typeof item.reference === "string" ? item.reference : undefined, receivedAt: typeof item.receivedAt === "string" ? item.receivedAt : "" }]
                  : [];
              })
            : []}
          onHold={lifecycle.onHold}
          holdReason={lifecycle.holdReason}
          brandJobNoForPartOrder={lifecycle.brandJobNoForPartOrder}
          estimateApproved={lifecycle.estimateApproved}
          underWarranty={isUnderWarranty(record)}
          warrantyStatus={typeof record["warrantyStatus"] === "string" ? (record["warrantyStatus"] as string) : undefined}
          invoiceId={lifecycle.invoiceId}
          cancelledAt={lifecycle.cancelledAt}
          cancelReason={lifecycle.cancelReason}
          stageHistory={lifecycle.stageHistory}
          receivedDate={typeof record["receivedDate"] === "string" ? (record["receivedDate"] as string) : undefined}
          recordCreatedAt={typeof record["recordCreatedAt"] === "string" ? (record["recordCreatedAt"] as string) : undefined}
          initialNowMs={Date.now()}
          bomMaterials={bomMaterials}
          solutionOptions={solutionOptions}
          partnerDefaultLaborCharge={partner?.defaultLaborCharge ?? 0}
          brandOptions={brandOptions}
          modelOptions={modelOptions}
          staffNameOptions={staffNameOptions}
          addBrandAction={brandsTier.allowed ? createServiceCentreBrandInlineAction.bind(null, params.partnerId) : undefined}
          addModelAction={modelsTier.allowed ? createServiceCentreModelInlineAction.bind(null, params.partnerId) : undefined}
          addBomMaterialAction={bomTier.allowed ? createServiceCentreBomMaterialInlineAction.bind(null, params.partnerId) : undefined}
          addSolutionAction={createServiceCentreSolutionInlineAction.bind(null, params.partnerId)}
          addStaffNameAction={
            staffNamesTier.allowed ? createServiceCentreStaffNameInlineAction.bind(null, params.partnerId) : undefined
          }
          customerDataUnlocked={customerDataUnlocked}
          materialAvailability={materialAvailability}
          createPnaAction={createPnaEntryAction.bind(null, params.partnerId)}
        />

        {/* Everything below is secondary detail, not a second page header —
            the WO#/customer/device summary, back/print/proceed/cancel
            actions and Edit/Delete all now live once, in the unified
            header WorkorderLifecycle renders above. The old "More details"
            field grid (Customer Email, Company, GSTIN, address/city/state/
            pincode, priority, dates, cost tracking, notes, etc.) has been
            removed outright — AN-CRM's real job-sheet detail page has no
            equivalent section, and it was pure duplication/clutter here.
            This block now only holds the Activity timeline and Related
            records rail, via RecordDetail with an empty `fields` list
            (RecordDetail only renders the field-grid box when fields is
            non-empty, so passing none renders nothing extra). */}
        <div className="mt-8">
        <RecordDetail
          fields={[]}
          recordLabel={recordLabel}
          searchParams={searchParams}
          timeline={timeline}
          related={serviceCentreRelated}
        />
        </div>
      </div>
    </AppShell>
  );
}

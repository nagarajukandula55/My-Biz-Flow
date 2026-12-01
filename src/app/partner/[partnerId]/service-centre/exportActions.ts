"use server";

import { requirePartnerSessionForPage, requireSessionPartnerId, PartnerAuthorizationError } from "@/lib/requirePartnerSession";
import { assertModuleAccess, assertPageTierAccess } from "@/lib/tenant";
import { isCustomerDataUnlocked } from "@/lib/customerDataAccess";
import { listBusinessRecords } from "@/lib/businessRecords";
import { filterWorkorderExportRows, type WorkorderExportFilters } from "@/lib/serviceCentreExportFilters";

export async function loadWorkorderExportRows(partnerId: string, filters: WorkorderExportFilters) {
  const session = await requirePartnerSessionForPage(partnerId);
  if (session.kind === "staff") throw new PartnerAuthorizationError("Workorder export requires an owner or admin session.");
  await assertModuleAccess(partnerId, "service-centre");
  const rows = await listBusinessRecords(partnerId, "service-centre");
  return filterWorkorderExportRows(rows, filters);
}

export async function loadCustomerExportRows(partnerId: string) {
  await requireSessionPartnerId(partnerId);
  await assertModuleAccess(partnerId, "service-centre");
  await assertPageTierAccess(partnerId, "service-centre.customers.list");
  if (!(await isCustomerDataUnlocked(partnerId))) throw new Error("Customer data is locked. Unlock it again to export.");
  return listBusinessRecords(partnerId, "service-centre-customers");
}

export async function loadInquiryExportRows(partnerId: string) {
  await requireSessionPartnerId(partnerId);
  await assertModuleAccess(partnerId, "service-centre");
  return listBusinessRecords(partnerId, "service-centre-inquiry");
}

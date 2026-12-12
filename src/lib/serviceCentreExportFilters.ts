import type { Row } from "@/components/DataTable";
import { normalizeServiceCentreStatus } from "@/lib/sample-data/service-centre";

export type WorkorderExportFilters = {
  status?: string;
  brandName?: string;
  engineerName?: string;
  paymentMode?: string;
  warrantyStatus?: string;
  from?: string;
  to?: string;
  q?: string;
};

const SEARCH_FIELDS = ["id", "customer", "device", "customerPhone"];

/** Match the list's summary/export scope; milestone cards are selectors, not export filters. */
export function filterWorkorderExportRows(rows: Row[], filters: WorkorderExportFilters): Row[] {
  const { status, brandName, engineerName, paymentMode, warrantyStatus, from, to, q } = filters;
  const query = typeof q === "string" ? q.toLowerCase() : undefined;
  return rows.map(normalizeServiceCentreStatus).filter((row) => {
    if (status && String(row["status"] ?? "") !== status) return false;
    if (brandName && String(row["brandName"] ?? "") !== brandName) return false;
    if (engineerName && String(row["engineerName"] ?? "") !== engineerName) return false;
    if (paymentMode && String(row["paymentMode"] ?? "") !== paymentMode) return false;
    if (warrantyStatus && String(row["warrantyStatus"] ?? "") !== warrantyStatus) return false;
    const receivedDate = String(row["receivedDate"] ?? "");
    if (from && receivedDate < from) return false;
    if (to && receivedDate > to) return false;
    if (query && !SEARCH_FIELDS.some((f) => String(row[f] ?? "").toLowerCase().includes(query))) return false;
    return true;
  });
}

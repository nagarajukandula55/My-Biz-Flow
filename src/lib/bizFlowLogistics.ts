export type BizLocation = { code: string; name: string; address: string; city: string; pincode: string; pickupEnabled: boolean; deliveryEnabled: boolean; contactName?: string | null; contactPhone?: string | null };
export type BizOverview = {
  status: "NOT_CONFIGURED" | "PENDING" | "ACTIVE" | "DISABLED";
  locations?: BizLocation[];
  requests?: { id: string; status: string; createdAt: string; awb: string | null; tracking: string | null; documents: { id: string; name: string }[] }[];
  invoices?: { id: string; number: string; status: string; totalPaisa: number; dueAt: string | null }[];
  rate?: { taxBasisPoints: number | null; paymentDays: number | null } | null;
  pricing?: {
    pickups: { code: string; pincode: string; state: string | null; zone: string | null }[];
    cards: { zone: string; services: { service: string; source: string; rows: { lane: string; minWeightKg: number; maxWeightKg: number; weightBasis: string; sellRate: number }[] }[] }[];
  };
};
function config() {
  const key = process.env.AN_LOGISTICS_INTEGRATION_KEY;
  let origin: string;
  try {
    const url = new URL(process.env.AN_LOGISTICS_URL || "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error();
    origin = url.origin;
  } catch { throw new Error("AN Logistics integration is not configured."); }
  if (!key || key.length < 32) throw new Error("AN Logistics integration is not configured.");
  return { key, origin };
}
export async function bizFlowFetch(path: string, partnerId: string, body?: Record<string, unknown>, previewPincode?: string) {
  const { key, origin } = config();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(partnerId)) throw new Error("Invalid partner ID.");
  const url = new URL("/api/integrations/my-biz-flow/" + path, origin);
  if (!body) url.searchParams.set("partnerRef", partnerId);
  if (!body && previewPincode && /^[1-9]\d{5}$/.test(previewPincode)) url.searchParams.set("previewPincode", previewPincode);
  const res = await fetch(url, { method: body ? "POST" : "GET", headers: { "x-biz-flow-key": key, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify({ ...body, partnerRef: partnerId }) } : {}), cache: "no-store", signal: AbortSignal.timeout(15000), redirect: "error" });
  if (!res.ok) throw new Error(res.status === 409 ? "Service state changed or request conflicted. Refresh and retry." : res.status === 400 ? "Check the information entered." : "AN Logistics is unavailable. Contact support.");
  return res;
}
export async function bizOverview(partnerId: string, previewPincode?: string): Promise<BizOverview> {
  return (await bizFlowFetch("overview", partnerId, undefined, previewPincode)).json() as Promise<BizOverview>;
}
export type BizInvoice = {
  number: string; status: string; issuedAt: string | null; dueAt: string | null;
  billTo: { name?: string; address?: string; gstin?: string | null };
  seller: { name?: string; address?: string; gstin?: string | null };
  subtotalPaisa: number; taxPaisa: number; totalPaisa: number;
  lines: { awb: string; chargeableKg: number; stepKg: number; pricePerStepPaisa: number; taxBasisPoints: number; amountPaisa: number; taxPaisa: number; pricingNote?: string | null }[];
};

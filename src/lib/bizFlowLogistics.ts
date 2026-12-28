export type BizLocation = { locationId?: string; code: string; name: string; address: string; city: string; pincode: string; state?: string | null; pickupEnabled: boolean; deliveryEnabled: boolean; telegramLinked?: boolean; contactName?: string | null; contactPhone?: string | null };
export type ShipmentBox = { weightKg: number; lengthCm: number; breadthCm: number; heightCm: number };
export type BizOverview = {
  status: "NOT_CONFIGURED" | "PENDING" | "ACTIVE" | "DISABLED";
  logisticsId?: string | null;
  agreements?: { id: string; title: string; status: string; embeddedClient?: boolean }[];
  telegramLinked?: boolean;
  billing?: { name: string | null; address: string | null; state: string | null; email: string | null; gstin: string | null; phone: string | null } | null;
  shipments?: { id: string; awb: string; bookedAt: string; status: string; destination: string; weightKg: number | null;
    lengthCm: number | null; breadthCm: number | null; heightCm: number | null; boxes?: ShipmentBox[] | null;
    events: { status: string; eventAt: string; note: string | null }[]; documents: { id: string; name: string }[] }[];
  locations?: BizLocation[];
  requests?: { id: string; status: string; createdAt: string; awb: string | null; tracking: string | null; documents: { id: string; name: string }[];
    payment?: { id: string; status: string; checkoutUrl: string | null } | null;
    boxes?: ShipmentBox[] | null; packedItems?: { name: string; quantity: number }[] | null; declaredValuePaisa?: number | null; insuranceRequired?: boolean | null;
    bookingMeta?: { pickupContactName: string; pickupContactPhone: string; deliveryContactName: string; deliveryContactPhone: string; pickupDate: string; invoiceNumber: string; ewayBill: string } | null;
    insurancePremiumPaisa?: number | null; approvedAmountPaisa?: number | null; approvedInsurancePaisa?: number | null; approvedExtrasPaisa?: number | null; approvedTaxBasisPoints?: number | null }[];
  invoices?: { id: string; number: string; status: string; totalPaisa: number; dueAt: string | null }[];
  rate?: { taxBasisPoints: number | null; paymentDays: number | null; billingCycle?: "PER_SHIPMENT" | "FORTNIGHTLY" | "MONTHLY" } | null;
  pricing?: {
    pickups: { code: string; pincode: string; state: string | null; zone: string | null }[];
    cards: { zone: string; services: { service: string; source: string; rows: { lane: string; minWeightKg: number; maxWeightKg: number; weightBasis: string; sellRate: number }[] }[] }[];
  };
};
export class LogisticsConnectionError extends Error {
  constructor(public readonly reason: "missing_url" | "invalid_url" | "missing_key" | "network" | "unauthorized" | "upstream", public readonly status?: number) {
    super(status === 409 ? "Service state changed or request conflicted. Refresh and retry." : status === 400 ? "Check the information entered." : "AN Logistics connection is unavailable.");
    this.name = "LogisticsConnectionError";
  }
}

function config() {
  const key = process.env.AN_LOGISTICS_INTEGRATION_KEY;
  if (!process.env.AN_LOGISTICS_URL) throw new LogisticsConnectionError("missing_url");
  let origin: string;
  try {
    const url = new URL(process.env.AN_LOGISTICS_URL || "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error();
    origin = url.origin;
  } catch { throw new LogisticsConnectionError("invalid_url"); }
  if (!key || key.length < 32) throw new LogisticsConnectionError("missing_key");
  return { key, origin };
}
export async function bizFlowFetch(path: string, partnerId: string, body?: Record<string, unknown>, previewPincode?: string, previewState?: string, awb?: string) {
  const { key, origin } = config();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(partnerId)) throw new Error("Invalid partner ID.");
  const url = new URL("/api/integrations/my-biz-flow/" + path, origin);
  if (!body) url.searchParams.set("partnerRef", partnerId);
  if (!body && previewPincode && /^[1-9]\d{5}$/.test(previewPincode)) url.searchParams.set("previewPincode", previewPincode);
  if (!body && previewState && previewState.length <= 100) url.searchParams.set("previewState", previewState);
  if (!body && awb && /^[A-Z0-9_-]{3,80}$/.test(awb)) url.searchParams.set("awb", awb);
  let res: Response;
  try {
    res = await fetch(url, { method: body ? "POST" : "GET", headers: { "x-biz-flow-key": key, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify({ ...body, partnerRef: partnerId }) } : {}), cache: "no-store", signal: AbortSignal.timeout(15000), redirect: "error" });
  } catch { throw new LogisticsConnectionError("network"); }
  if (res.status === 401 || res.status === 403) throw new LogisticsConnectionError("unauthorized", res.status);
  if (!res.ok) throw new LogisticsConnectionError("upstream", res.status);
  return res;
}
export async function bizOverview(partnerId: string, previewPincode?: string, previewState?: string, awb?: string): Promise<BizOverview> {
  return (await bizFlowFetch("overview", partnerId, undefined, previewPincode, previewState, awb)).json() as Promise<BizOverview>;
}
export type BizInvoice = {
  hasPdf?: boolean;
  paymentDays?: number;
  invoiceDetails?: { sacCode: string; placeOfSupply: string; sellerState: string; buyerState: string; reverseCharge: boolean; amountInWords?: string;
    billingPeriod?: string | null; shipments?: { awb: string; bookedDate: string; destination: string }[];
    signatory: string; irn: string | null; signedQr: string | null; cgst: number; sgst: number; igst: number;
    taxRows: { rate: number; taxable: number; cgst: number; sgst: number; igst: number; cgstRate: number; sgstRate: number; igstRate: number }[] } | null;
  accountingCheckoutUrl?: string | null;
  number: string; status: string; issuedAt: string | null; dueAt: string | null;
  paymentInstructions?: { beneficiary: string; bankName: string; accountNumber: string; ifsc: string; upiId: string | null } | null;
  paymentClaimRef?: string | null; paymentClaimMethod?: string | null; paymentRef?: string | null;
  billTo: { name?: string; address?: string; gstin?: string | null; email?: string | null; phone?: string | null };
  seller: { name?: string; legalName?: string; address?: string; gstin?: string | null; email?: string | null; phone?: string | null;
    bankDetails?: { bankName: string; accountHolderName: string | null; accountNumber: string; ifsc: string | null } | null };
  subtotalPaisa: number; taxPaisa: number; totalPaisa: number;
  lines: { awb: string; chargeableKg: number; stepKg: number; pricePerStepPaisa: number; taxBasisPoints: number; amountPaisa: number; taxPaisa: number; pricingNote?: string | null; insurancePaisa?: number | null; extrasPaisa?: number | null; deliveryAddress?: string | null }[];
};

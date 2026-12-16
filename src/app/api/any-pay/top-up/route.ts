import { NextResponse } from "next/server";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { env } from "@/lib/env";
import { topUpServiceError, walletCheckoutUrl } from "@/lib/anyPayCheckoutUrl";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  let body: { partnerId: string; amount: number; requestKey: string };
  try {
    body = await request.json();
    await requireSessionPartnerId(body.partnerId);
  } catch { return NextResponse.json({ error: "Sign in as the partner to continue." }, { status: 401 }); }
  if (!Number.isFinite(body.amount) || body.amount < 1 || body.amount > 9999999999 || Math.abs(body.amount * 100 - Math.round(body.amount * 100)) > 0.00001 ||
      typeof body.requestKey !== "string" || !/^[a-f0-9-]{36}$/i.test(body.requestKey))
    return NextResponse.json({ error: "Enter a valid amount." }, { status: 400 });
  const partner = await getPartner(body.partnerId);
  if (!partner) return NextResponse.json({ error: "Partner not found." }, { status: 404 });
  let sales: URL, key: string;
  try {
    sales = new URL(env.centralApiUrl()); key = env.centralApiKey();
    if (sales.protocol !== "https:" || !(sales.pathname.endsWith("/api/external/sales") || sales.pathname.endsWith("/api/external/sales/"))) throw new Error();
  } catch {
    return NextResponse.json({ error: "The accounting connection is not configured. Ask the administrator to check CENTRAL_API_URL and CENTRAL_API_KEY." }, { status: 503 });
  }
  try {
    const endpoint = new URL("/api/external/wallet/top-up", sales.origin);
    const response = await fetch(endpoint, { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ ownerType: "PARTNER", ownerId: partner.id, ownerLabel: partner.businessName, amount: body.amount,
        idempotencyKey: "my-biz-flow:topup:" + partner.id + ":" + body.requestKey }), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("[ANy Pay] Accounting top-up rejected", { status: response.status });
      return NextResponse.json({ error: topUpServiceError(response.status, data.error) }, { status: 503 });
    }
    const checkoutUrl = walletCheckoutUrl(data.checkoutUrl, data.topUpId, sales, process.env.CENTRAL_API_PUBLIC_ORIGIN);
    if (!checkoutUrl) {
      console.error("[ANy Pay] Accounting returned an unrecognized checkout origin or path");
      return NextResponse.json({ error: "Accounting created the request but its checkout address is not recognized. Contact Accounts before retrying." }, { status: 503 });
    }
    return NextResponse.json({ checkoutUrl });
  } catch {
    console.error("[ANy Pay] Accounting top-up connection failed");
    return NextResponse.json({ error: "Could not reach Accounting. Retry this request safely." }, { status: 503 });
  }
}

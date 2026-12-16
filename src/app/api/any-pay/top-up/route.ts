import { NextResponse } from "next/server";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { env } from "@/lib/env";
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
  try {
    const sales = new URL(env.centralApiUrl());
    if (sales.protocol !== "https:" || !sales.pathname.endsWith("/api/external/sales")) throw new Error("Configuration");
    const endpoint = new URL("/api/external/wallet/top-up", sales.origin);
    const response = await fetch(endpoint, { method: "POST", headers: { Authorization: "Bearer " + env.centralApiKey(), "Content-Type": "application/json" },
      body: JSON.stringify({ ownerType: "PARTNER", ownerId: partner.id, ownerLabel: partner.businessName, amount: body.amount,
        idempotencyKey: "my-biz-flow:topup:" + partner.id + ":" + body.requestKey }), cache: "no-store", signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.checkoutUrl !== "string") throw new Error("Top-up service unavailable or not enabled.");
    const checkout = new URL(data.checkoutUrl);
    if (checkout.origin !== sales.origin || !checkout.pathname.startsWith("/wallet-top-up/")) throw new Error("Invalid checkout URL.");
    return NextResponse.json({ checkoutUrl: checkout.toString() });
  } catch { return NextResponse.json({ error: "ANy Pay top-up is unavailable. Retry or contact accounts." }, { status: 503 }); }
}

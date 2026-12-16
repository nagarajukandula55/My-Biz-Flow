import { NextResponse } from "next/server";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { purchaseWithAnyPay } from "@/lib/anyPaySubscription";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  let partnerId: string;
  let renewalKey: string | undefined;
  try {
    const body = await request.json();
    partnerId = String(body.partnerId || "");
    await requireSessionPartnerId(partnerId);
    if (body.renewalKey !== undefined) {
      if (typeof body.renewalKey !== "string" || !/^[a-f0-9-]{36}$/i.test(body.renewalKey)) throw new Error("Invalid renewal key.");
      renewalKey = body.renewalKey;
    }
  } catch { return NextResponse.json({ error: "Sign in as the partner to continue." }, { status: 401 }); }
  try { return NextResponse.json(await purchaseWithAnyPay(partnerId, renewalKey)); }
  catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Payment could not be confirmed." }, { status: 409 });
  }
}

import { NextResponse } from "next/server";
import { bookingAnyPay } from "@/lib/anyPayBooking";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.partnerId !== "string" || typeof body.bookingId !== "string") throw new Error("Invalid booking.");
    return NextResponse.json(await bookingAnyPay(body.partnerId, body.bookingId, body.checkOnly === true));
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Payment unavailable." }, { status: 409 }); }
}

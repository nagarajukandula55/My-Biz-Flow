import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { POS_STAFF_SESSION_COOKIE } from "@/lib/pos/posAuth";

export async function GET(request: Request, { params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  (await cookies()).delete(POS_STAFF_SESSION_COOKIE);
  return NextResponse.redirect(new URL(`/partner/${params.partnerId}/pos/staff/login`, request.url));
}

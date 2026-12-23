import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { CUSTOMER_SESSION_COOKIE } from "@/lib/fieldForce/customerAuth";

export async function GET(request: Request, { params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  (await cookies()).delete(CUSTOMER_SESSION_COOKIE);
  return NextResponse.redirect(new URL(`/partner/${params.partnerId}/field-force/customer/login`, request.url));
}

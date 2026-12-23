import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { PROVIDER_SESSION_COOKIE } from "@/lib/fieldForce/providerAuth";

export async function GET(request: Request, { params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  (await cookies()).delete(PROVIDER_SESSION_COOKIE);
  return NextResponse.redirect(new URL(`/partner/${params.partnerId}/field-force/provider/login`, request.url));
}

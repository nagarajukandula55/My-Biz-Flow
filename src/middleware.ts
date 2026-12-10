
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

/**
 * Two independent gates:
 *
 * 1. Standalone Field Force deployment.
 * 2. Super Admin routes redirect to the separate Admin application.
 */

function next(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);

  return NextResponse.next({
    request: { headers },
  });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Standalone Field Force deployment.
  if (env.fieldForceStandalone()) {
    const partnerId = env.fieldForcePartnerId();

    const allowed =
      pathname === "/field-force-app" ||
      pathname === "/field-force-sw.js" ||
      pathname === "/field-force-customer-manifest.json" ||
      pathname === "/field-force-provider-manifest.json" ||
      pathname.startsWith("/api/field-force/") ||
      (partnerId &&
        (pathname.startsWith(
          `/partner/${partnerId}/field-force/customer`
        ) ||
          pathname.startsWith(
            `/partner/${partnerId}/field-force/provider`
          )));

    if (!allowed) {
      return NextResponse.redirect(
        new URL("/field-force-app", request.url)
      );
    }

    return next(request);
  }

  // Super Admin application redirect.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminUrls = env.adminAppUrls();
    const primaryAdminUrl = adminUrls[0];

    if (!primaryAdminUrl) {
      return new NextResponse(
        "Super Admin application is not configured.",
        { status: 503 }
      );
    }

    let target: URL;

    try {
      target = new URL(primaryAdminUrl);

      // Only allow HTTPS production destinations.
      if (target.protocol !== "https:") {
        throw new Error("Admin URL must use HTTPS");
      }
    } catch {
      return new NextResponse(
        "Invalid Super Admin application configuration.",
        { status: 503 }
      );
    }

    target.pathname =
      pathname === "/admin"
        ? "/admin"
        : pathname;

    target.search = request.nextUrl.search;

    return NextResponse.redirect(target);
  }

  return next(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|sw.js|robots.txt|sitemap.xml|llms.txt|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|json|txt|xml|webmanifest)$).*)",
  ],
};

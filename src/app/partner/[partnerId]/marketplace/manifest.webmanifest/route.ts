import { NextResponse } from "next/server";

/**
 * Per-partner PWA manifest for the Marketplace / Partner Aggregator module — same generated-
 * per-partnerId pattern as HRMS/Service Centre's manifest.webmanifest/route.ts.
 * Reuses the shared /logo-mark.png icon for consistency with the other
 * modules on this pattern. No separate unauthenticated staff login, so this
 * route needs no session-gate exemption in middleware.
 */
export async function GET(_request: Request, { params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const { partnerId } = params;
  const basePath = `/partner/${partnerId}/marketplace`;

  return NextResponse.json(
    {
      name: "Marketplace / Partner Aggregator",
      short_name: "Marketplace",
      description: "Multiple partners under one umbrella.",
      start_url: basePath,
      scope: basePath,
      display: "standalone",
      background_color: "#0B0F19",
      theme_color: "#0B0F19",
      orientation: "portrait",
      icons: [{ src: "/logo-mark.png", sizes: "any", type: "image/png", purpose: "any maskable" }],
    },
    { headers: { "Content-Type": "application/manifest+json" } }
  );
}

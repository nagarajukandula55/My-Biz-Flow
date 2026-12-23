import { NextResponse } from "next/server";

/**
 * Per-partner PWA manifest for the Manufacturing / Production module —
 * same generated-per-partnerId pattern as HRMS/Service Centre's
 * manifest.webmanifest/route.ts. No separate unauthenticated staff login,
 * so this route needs no session-gate exemption in middleware.
 */
export async function GET(_request: Request, { params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  const { partnerId } = params;
  const basePath = `/partner/${partnerId}/manufacturing`;

  return NextResponse.json(
    {
      name: "Manufacturing / Production",
      short_name: "Manufacturing",
      description: "Bill of materials, production work orders, raw material consumption.",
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

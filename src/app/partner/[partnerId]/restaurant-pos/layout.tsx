import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { assertModuleAccess } from "@/lib/tenant";

/**
 * PWA metadata for the whole Restaurant POS subtree — same pattern as
 * HRMS/Service Centre's layout.tsx. Lets staff "Add to Home Screen" and get
 * a real app icon that opens straight into this partner's Restaurant POS
 * in standalone mode.
 */
export async function generateMetadata({ params: requestParams }: { params: Promise<{ partnerId: string }> }): Promise<Metadata> {
  const params = await requestParams;

  return {
    manifest: `/partner/${params.partnerId}/restaurant-pos/manifest.webmanifest`,
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Restaurant POS" },
    icons: { apple: [{ url: "/logo-mark.png" }] },
  };
}

export const viewport: Viewport = { themeColor: "#0B0F19" };

export default async function RestaurantPosLayout({ children, params: requestParams }: { children: ReactNode; params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;

  await requireSessionPartnerId(params.partnerId);
  await assertModuleAccess(params.partnerId, "restaurant-pos");
  return children;
}

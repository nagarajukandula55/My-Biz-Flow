import type { ReactNode } from "react";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
export default async function InteriorDesignLayout({ children, params: requestParams }: { children: ReactNode; params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;
 await requireSessionPartnerId(params.partnerId); return children; }

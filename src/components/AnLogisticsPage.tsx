import Link from "@/components/NoPrefetchLink";
import { AppShell } from "@/components/AppShell";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { bizOverview } from "@/lib/bizFlowLogistics";
import { BizFlowLogistics } from "@/components/BizFlowLogistics";

export async function AnLogisticsPage({ partnerId, mode, awb }: { partnerId: string; mode: "service" | "settings"; awb?: string }) {
  if (await getSessionPartnerId() !== partnerId) return <AppShell topbarTitle="AN Logistics"><p className="p-4">Sign in as the partner owner to manage this service.</p></AppShell>;
  const partner = await getPartner(partnerId);
  if (!partner || partner.status !== "Active") return <AppShell topbarTitle="AN Logistics"><p>Active partner account required.</p></AppShell>;
  const service = `/partner/${partnerId}/logistics-service`;
  const settings = `/partner/${partnerId}/settings/an-logistics`;
  let overview;
  try { overview = await bizOverview(partnerId, partner.pincode, partner.state, awb?.trim().toUpperCase()); }
  catch { return <AppShell topbarTitle="AN Logistics"><div className="p-4"><h1 className="font-bold">AN Logistics</h1><p>Service connection is unavailable. Contact your My Biz Flow administrator to configure the integration.</p></div></AppShell>; }
  return <AppShell topbarTitle={mode === "settings" ? "AN Logistics settings" : "AN Logistics"}>
    <div className="mx-auto max-w-4xl px-4 pt-4">
      <Link href={mode === "settings" ? service : settings} className="btn-outline">
        {mode === "settings" ? "Open logistics service" : "Service settings"}
      </Link>
    </div>
    <BizFlowLogistics partnerId={partnerId} mode={mode} searchedAwb={awb} profile={{ businessName: partner.businessName, businessEmail: partner.businessEmail, businessContact: partner.businessContact, addressLine: partner.addressLine, city: partner.city, state: partner.state, pincode: partner.pincode, gstin: partner.gstin }} overview={overview}/>
  </AppShell>;
}

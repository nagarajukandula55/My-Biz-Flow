import Link from "@/components/NoPrefetchLink";
import { AppShell } from "@/components/AppShell";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { bizOverview } from "@/lib/bizFlowLogistics";
import { BizFlowLogistics } from "@/components/BizFlowLogistics";

export const dynamic = "force-dynamic";
export default async function AnLogisticsPage({ params }: { params: Promise<{ partnerId: string }> }) {
  const { partnerId } = await params;
  if (await getSessionPartnerId() !== partnerId) return <AppShell topbarTitle="AN Logistics"><p className="p-4">Sign in as the partner owner to manage this service.</p></AppShell>;
  const partner = await getPartner(partnerId);
  if (!partner || partner.status !== "Active") return <AppShell topbarTitle="AN Logistics"><p>Active partner account required.</p></AppShell>;
  let overview;
  try { overview = await bizOverview(partnerId, partner.pincode); }
  catch { return <AppShell topbarTitle="AN Logistics"><div className="p-4"><h1 className="font-bold">AN Logistics</h1><p>Service connection is unavailable. Contact your My Biz Flow administrator to configure the integration.</p><Link href={`/partner/${partnerId}/settings/integrations`}>Back to integrations</Link></div></AppShell>; }
  return <AppShell topbarTitle="AN Logistics"><Link href={`/partner/${partnerId}/settings/integrations`} className="btn-outline m-4">Back to integrations</Link>
    <BizFlowLogistics partnerId={partnerId} profile={{ businessName: partner.businessName, businessEmail: partner.businessEmail, businessContact: partner.businessContact, addressLine: partner.addressLine, city: partner.city, pincode: partner.pincode, gstin: partner.gstin }} overview={overview}/></AppShell>;
}

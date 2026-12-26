import Link from "@/components/NoPrefetchLink";
import { AppShell } from "@/components/AppShell";
import { StatusChip } from "@/components/StatusChip";
import { registerPage } from "@/lib/designer/registry";
import { requirePartnerSessionForPage } from "@/lib/requirePartnerSession";
import { PARTNER_INTEGRATIONS } from "@/lib/integration/partnerIntegrationCatalog";

registerPage({
  id: "settings.partner-integrations",
  moduleSlug: "platform",
  title: "Settings — Integrations",
  path: "/partner/[partnerId]/settings/integrations",
  kind: "form",
  superAdminOnly: false,
  customizableRegions: [],
  explanation: "Partner-owned integration catalog. AN Logistics service requests are available when the platform connection is configured.",
  sourceFile: "src/app/partner/[partnerId]/settings/integrations/page.tsx",
});
export default async function PartnerIntegrationsPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;
  await requirePartnerSessionForPage(params.partnerId);
  return <AppShell topbarTitle="Integrations"><div className="mbf-page">
    <div className="border-b border-border bg-bg-raised px-6 py-5"><div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="font-display text-xl font-bold text-text">Partner integrations</h1><p className="mt-2 text-sm text-text-muted">Request and manage available services for this business.</p></div>
      <Link href={`/partner/${params.partnerId}/settings`} className="btn-outline">Back to settings</Link>
    </div></div>
    <div className="grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">{PARTNER_INTEGRATIONS.map(integration => <section key={integration.id} className="rounded-md border border-border bg-bg-raised p-4">
      <div className="flex items-start justify-between gap-3"><h2 className="font-display text-base font-bold text-text">{integration.name}</h2>
        <StatusChip label={integration.id === "an-logistics" ? "Service setup" : "Not connected"} variant="warning"/></div>
      <p className="mt-3 text-sm text-text-muted">{integration.description}</p>
      {integration.id === "an-logistics" ? <Link href={`/partner/${params.partnerId}/settings/an-logistics`} className="btn-outline mt-4 block w-full text-center">Configure AN Logistics</Link> :
        <button type="button" disabled className="btn-outline mt-4 w-full cursor-not-allowed opacity-60">Setup connection coming next</button>}
    </section>)}</div>
  </div></AppShell>;
}

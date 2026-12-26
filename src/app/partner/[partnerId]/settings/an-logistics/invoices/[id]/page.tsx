import { notFound } from "next/navigation";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { bizFlowFetch, type BizInvoice } from "@/lib/bizFlowLogistics";
import { PrintBizInvoice } from "@/components/PrintBizInvoice";
export const dynamic = "force-dynamic";
export default async function InvoicePage({ params }: { params: Promise<{ partnerId: string; id: string }> }) {
  const { partnerId, id } = await params;
  if (await getSessionPartnerId() !== partnerId || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();
  if ((await getPartner(partnerId))?.status !== "Active") notFound();
  let invoice: BizInvoice;
  try { invoice = await (await bizFlowFetch("invoice/" + encodeURIComponent(id), partnerId)).json() as BizInvoice; }
  catch { notFound(); }
  const money = (n: number) => (n / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return <main className="mx-auto max-w-4xl space-y-4 bg-bg-raised p-6 text-sm text-text print:bg-white print:text-black">
    <div className="flex justify-between"><h1 className="text-xl font-bold">{invoice.number}</h1><PrintBizInvoice/></div>
    <p>{invoice.status} · Issued {invoice.issuedAt?.slice(0,10)} · Due {invoice.dueAt?.slice(0,10)}</p>
    <div className="grid gap-4 sm:grid-cols-2"><div><strong>Seller</strong><p>{invoice.seller.name}</p><p>{invoice.seller.address}</p><p>{invoice.seller.gstin}</p></div>
      <div><strong>Bill to</strong><p>{invoice.billTo.name}</p><p>{invoice.billTo.address}</p><p>{invoice.billTo.gstin}</p></div></div>
    <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>AWB</th><th>Charge kg</th><th>Rate / step</th><th>Step kg</th><th>Amount ₹</th><th>Tax ₹</th></tr></thead><tbody>
      {invoice.lines.map(l => <tr key={l.awb} className="border-t"><td>{l.awb}</td><td>{l.chargeableKg}</td><td>{money(l.pricePerStepPaisa)}</td><td>{l.stepKg}</td><td>{money(l.amountPaisa)}</td><td>{money(l.taxPaisa)} ({l.taxBasisPoints / 100}%)</td></tr>)}
    </tbody></table></div>
    <div className="text-right"><p>Subtotal ₹{money(invoice.subtotalPaisa)}</p><p>Tax ₹{money(invoice.taxPaisa)}</p><strong>Total ₹{money(invoice.totalPaisa)}</strong></div>
    {invoice.lines.filter(l => l.pricingNote).map(l => <p key={l.awb}>{l.awb} · {l.pricingNote}</p>)}
    <a className="text-accent underline print:hidden" href={`/partner/${partnerId}/settings/an-logistics`}>Back to AN Logistics</a>
  </main>;
}

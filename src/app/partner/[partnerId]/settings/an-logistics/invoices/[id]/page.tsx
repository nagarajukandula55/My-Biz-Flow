import { notFound } from "next/navigation";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { getPartner } from "@/lib/partnerData";
import { bizFlowFetch, type BizInvoice } from "@/lib/bizFlowLogistics";
import { PrintBizInvoice } from "@/components/PrintBizInvoice";
import { LogisticsInvoiceDocument } from "@/components/LogisticsInvoiceDocument";
import { LogisticsInvoicePayment } from "@/components/LogisticsInvoicePayment";

export const dynamic = "force-dynamic";
function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }) : "";
}
export default async function InvoicePage({ params }: { params: Promise<{ partnerId: string; id: string }> }) {
  const { partnerId, id } = await params;
  if (await getSessionPartnerId() !== partnerId || !/^[A-Za-z0-9_-]{1,100}$/.test(id)) notFound();
  if ((await getPartner(partnerId))?.status !== "Active") notFound();
  let invoice: BizInvoice;
  try { invoice = await (await bizFlowFetch("invoice/" + encodeURIComponent(id), partnerId)).json() as BizInvoice; }
  catch { notFound(); }
  return <main className="mx-auto max-w-4xl space-y-4 p-4">
    {invoice.hasPdf && <a className="btn-outline print:hidden" href={`/api/partner/${partnerId}/an-logistics/invoice-pdf/${id}`}>Download invoice PDF</a>}
    <LogisticsInvoiceDocument printControl={<PrintBizInvoice/>} data={{
      number: invoice.number, status: invoice.status, issued: date(invoice.issuedAt), due: date(invoice.dueAt), paymentDays: invoice.paymentDays,
      billingPeriod: invoice.invoiceDetails?.billingPeriod ?? undefined,
      seller: { ...invoice.seller, legalName: invoice.seller.legalName ?? invoice.seller.name }, buyer: invoice.billTo, bankDetails: invoice.seller.bankDetails,
      details: invoice.invoiceDetails, subtotal: invoice.subtotalPaisa, tax: invoice.taxPaisa, total: invoice.totalPaisa,
      paymentRef: invoice.paymentRef, lines: invoice.lines,
    }}/>
    <LogisticsInvoicePayment partnerId={partnerId} invoiceId={id} invoice={invoice}/>
    <a className="text-accent underline print:hidden" href={`/partner/${partnerId}/logistics-service`}>Back to AN Logistics</a>
  </main>;
}

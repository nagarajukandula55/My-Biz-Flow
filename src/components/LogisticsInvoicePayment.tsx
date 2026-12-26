import type { BizInvoice } from "@/lib/bizFlowLogistics";

export function LogisticsInvoicePayment({ invoice }: { partnerId: string; invoiceId: string; invoice: BizInvoice }) {
  if (invoice.status === "PAID") return <p className="print:hidden">Payment verified {invoice.paymentRef && `· ${invoice.paymentRef}`}</p>;
  if (invoice.status !== "ISSUED") return null;
  const url = invoice.accountingCheckoutUrl;
  return <section className="space-y-3 rounded-md border border-border p-4 print:hidden">
    <h2 className="font-semibold">Pay with ANy Pay</h2>
    {url && /^https:\/\/[^\s]+\/pay\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(url)
      ? <><p>Pay the full invoice using the merchant UPI QR. Accounts will verify receipt.</p>
          <a className="btn-outline inline-block" href={url} target="_blank" rel="noopener noreferrer">Open ANy Pay checkout</a></>
      : <p>Checkout is awaiting setup by AN Logistics. Contact your account manager.</p>}
  </section>;
}

"use client";
export function PrintBizInvoice() {
  return <button type="button" className="btn-outline print:hidden" onClick={() => window.print()}>Print / save PDF</button>;
}

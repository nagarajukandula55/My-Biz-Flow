"use client";
export function PrintBizInvoice() {
  return <button type="button" className="btn-outline print:hidden" onClick={event => {
    const invoice = event.currentTarget.closest("[data-invoice-print]");
    if (!invoice) return;
    document.body.classList.add("printing-invoice"); invoice.classList.add("selected-invoice");
    window.addEventListener("afterprint", () => { document.body.classList.remove("printing-invoice"); invoice.classList.remove("selected-invoice"); }, { once: true });
    window.print();
  }}>Print / save PDF</button>;
}

export function ApprovedShipmentCharges({ amount, insurance, extras, taxBasisPoints }: {
  amount: number; insurance: number; extras: number; taxBasisPoints?: number | null;
}) {
  const gst = taxBasisPoints == null ? null : Math.round(amount * taxBasisPoints / 10000);
  const money = (paisa: number) => (paisa / 100).toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });
  const rows = [
    ["Freight", amount - insurance - extras], ["Insurance", insurance], ["Additional charges", extras],
    ["Subtotal before GST", amount], [taxBasisPoints == null ? "GST" : `GST (${taxBasisPoints / 100}%)`, gst],
  ] as const;
  return <div className="my-3 overflow-x-auto"><table className="w-full max-w-lg text-left text-sm">
    <caption className="pb-2 text-left font-semibold">Approved charges</caption>
    <thead><tr className="border-b border-border"><th className="p-2">Charge</th><th className="p-2 text-right">Amount</th></tr></thead>
    <tbody>{rows.map(([label, value]) => <tr key={label} className="border-b border-border"><th scope="row" className="p-2 font-normal">{label}</th>
      <td className="p-2 text-right">{value == null ? "Pending" : money(value)}</td></tr>)}
      <tr className="font-semibold"><th className="p-2">Total including GST</th><td className="p-2 text-right">{gst == null ? "Pending" : money(amount + gst)}</td></tr>
    </tbody></table></div>;
}

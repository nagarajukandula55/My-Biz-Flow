import type { BizOverview } from "@/lib/bizFlowLogistics";
export function BizFlowRateCards({ pricing }: { pricing: NonNullable<BizOverview["pricing"]> }) {
  function unit(basis: string) {
    if (["UP_TO_BAND", "BAND", "PER_KG"].includes(basis)) return "per kg";
    if (basis === "ADDITIONAL_500G") return "per additional 500 g";
    return "per shipment";
  }
  return <section className="space-y-3 rounded-md border border-border bg-bg-raised p-4">
    <h2 className="font-semibold">MLB selling rate cards</h2>
    <p className="rounded-md border border-border p-2 text-sm font-medium">All displayed freight rates exclude GST. Applicable GST is added to the invoice. Agreed extra charges and optional insurance are separate.</p>
    {pricing.pickups.map(p => <p key={p.code} className="text-sm">{p.code} · {p.pincode} · {p.state ?? "State unavailable"} · {p.zone === "SZ" ? "South zone" : p.zone ?? "Awaiting AN zone confirmation"}</p>)}
    {pricing.cards.map(c => <details key={c.zone} className="border-t border-border py-2"><summary className="cursor-pointer font-medium">{c.zone === "SZ" ? "South zone" : c.zone} rates</summary>
      {c.services.map(s => <details key={s.service} className="my-2"><summary className="cursor-pointer text-sm">{s.service.replaceAll("_", " ")} · {s.source}</summary>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Lane</th><th>Weight slab kg</th><th>Selling rate excluding GST</th></tr></thead>
          <tbody>{s.rows.map((r, i) => <tr key={i} className="border-t border-border"><td>{r.lane}</td><td>{r.minWeightKg}–{r.maxWeightKg}</td><td>₹{r.sellRate.toFixed(2)} {unit(r.weightBasis)}</td></tr>)}</tbody></table></div>
      </details>)}</details>)}
    <p className="text-xs text-text-muted">Rates use the MLB selling reference, including the configured cost uplift and conservative pickup/book allowance. GST and exceptional charges are separate. AN Logistics confirms the service and destination lane before invoicing.</p>
  </section>;
}

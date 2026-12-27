import type { BizOverview } from "@/lib/bizFlowLogistics";

type Row = NonNullable<BizOverview["pricing"]>["cards"][number]["services"][number]["rows"][number];
function freight(card: { service: string; rows: Row[] }, lane: string, kg: number): number | null {
  if (kg <= 0 || kg > 1000) return null;
  const rows = card.rows.filter(r => r.lane === lane);
  if (card.service === "EXPRESS") {
    const flat = rows.filter(r => r.weightBasis === "FLAT" && kg <= r.maxWeightKg).sort((a,b) => a.maxWeightKg - b.maxWeightKg)[0];
    if (flat) return flat.sellRate;
    const base = rows.find(r => r.weightBasis === "FLAT" && r.maxWeightKg === 0.5);
    const extra = rows.find(r => r.weightBasis === "ADDITIONAL_500G");
    return base && extra ? base.sellRate + Math.ceil((kg - 0.5 - 1e-9) / 0.5) * extra.sellRate : null;
  }
  const first = [...rows].sort((a,b) => a.minWeightKg - b.minWeightKg || a.maxWeightKg - b.maxWeightKg)[0];
  if (!first) return null;
  const minimum = first.minWeightKg === 0 && [3, 5].includes(first.maxWeightKg) ? first.maxWeightKg : Math.max(1, first.minWeightKg);
  const billed = Math.max(minimum, Math.ceil(kg - 1e-9));
  const row = rows.filter(r => ["UP_TO_BAND", "BAND", "PER_KG"].includes(r.weightBasis) && billed >= r.minWeightKg && billed <= r.maxWeightKg)
    .sort((a,b) => a.maxWeightKg - b.maxWeightKg)[0];
  return row ? row.sellRate * billed : null;
}
export function ShipmentEstimate({ pricing, fields }: {
  pricing: NonNullable<BizOverview["pricing"]>; fields: Record<string, string>;
}) {
  const zone = pricing.pickups.find(p => p.code === fields.pickupCode)?.zone;
  const card = pricing.cards.find(c => c.zone === zone);
  const actual = Number(fields.weightKg), volume = Number(fields.lengthCm) * Number(fields.breadthCm) * Number(fields.heightCm);
  const money = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (!card || !Number.isFinite(volume) || volume <= 0 || actual <= 0) return <p className="text-sm text-text-muted">Select a pickup and enter package measurements to see a freight estimate.</p>;
  const quotes = card.services.flatMap(service => {
      const kg = Math.max(actual, Number((volume / (service.service === "SURFACE_CARGO" ? 4750 : 5000)).toFixed(3)));
      const prices = [...new Set(service.rows.map(r => r.lane))].map(lane => freight(service, lane, kg)).filter((v): v is number => v != null);
      if (!prices.length) return [];
      const low = Math.min(...prices), high = Math.max(...prices);
      return [{ service: service.service, kg, low, high }];
  });
  const range = (low: number, high: number) => low === high ? money(low) : `${money(low)}–${money(high)}`;
  return <section className="space-y-3 rounded-md border border-border bg-bg-raised p-3 text-sm"><h3 className="font-semibold">Shipment price estimate</h3>
    {quotes.length ? <div className="overflow-x-auto"><table className="w-full text-left">
      <thead><tr className="border-b border-border"><th className="p-2">Service</th><th className="p-2">Chargeable weight</th><th className="p-2">Our rate (excl. GST)</th></tr></thead>
      <tbody>{quotes.map(q => <tr key={q.service} className="border-b border-border align-top">
        <th scope="row" className="p-2 font-semibold">{q.service.replaceAll("_", " ")}</th><td className="p-2">{q.kg.toFixed(3)}</td>
        <td className="p-2 font-semibold">{range(q.low, q.high)}</td>
      </tr>)}</tbody></table></div> : <p>No matching rate is available. Contact AN Logistics for a quote.</p>}
    <p className="text-text-muted">Rates are per shipment. Ranges cover possible delivery routes. Applicable GST, selected insurance and any approved additional charges will be included later in the confirmed charges.</p>
  </section>;
}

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
export function ShipmentEstimate({ pricing, taxBasisPoints, fields }: {
  pricing: NonNullable<BizOverview["pricing"]>; taxBasisPoints: number | null; fields: Record<string, string>;
}) {
  const zone = pricing.pickups.find(p => p.code === fields.pickupCode)?.zone;
  const card = pricing.cards.find(c => c.zone === zone);
  const actual = Number(fields.weightKg), volume = Number(fields.lengthCm) * Number(fields.breadthCm) * Number(fields.heightCm);
  const value = Number(fields.declaredValue);
  const insurance = fields.insuranceRequired === "yes" && value > 0 ? Math.round(Math.round(value * 100) / 40) / 100 : 0;
  const money = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const tax = (freight: number) => taxBasisPoints == null ? null : Math.round((Math.round(freight * 100) + Math.round(insurance * 100)) * taxBasisPoints / 10000) / 100;
  if (!card || !Number.isFinite(volume) || volume <= 0 || actual <= 0) return <p className="text-sm text-text-muted">Select a pickup and enter package measurements to see a freight estimate.</p>;
  return <section className="space-y-2 rounded-md border border-border p-3 text-sm"><h3 className="font-semibold">Estimated shipment pricing</h3>
    <p className="font-medium">Freight estimates exclude GST. GST is estimated separately when the account rate is available.</p>
    {card.services.map(service => {
      const kg = Math.max(actual, Number((volume / (service.service === "SURFACE_CARGO" ? 4750 : 5000)).toFixed(3)));
      const prices = [...new Set(service.rows.map(r => r.lane))].map(lane => freight(service, lane, kg)).filter((v): v is number => v != null);
      if (!prices.length) return <p key={service.service}>{service.service.replaceAll("_", " ")} · No matching slab</p>;
      const low = Math.min(...prices), high = Math.max(...prices);
      const lowTax = tax(low), highTax = tax(high);
      return <div key={service.service}><p><strong>{service.service.replaceAll("_", " ")}</strong> · {kg.toFixed(3)} kg · Freight {money(low)}{high !== low && `–${money(high)}`} excluding GST</p>
        {lowTax != null && highTax != null && <p>Estimated GST {money(lowTax)}{highTax !== lowTax && `–${money(highTax)}`} · Estimated total including insurance and GST {money(low + insurance + lowTax)}{high !== low && `–${money(high + insurance + highTax)}`}</p>}</div>;
    })}
    <p className="text-text-muted">Insurance {money(insurance)} when selected. The range covers available lanes. AN Logistics confirms the service, lane, applicable extras and final amount. Tax shown uses the configured account rate.</p>
  </section>;
}

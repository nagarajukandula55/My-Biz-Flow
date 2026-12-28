"use client";

import { useState } from "react";
import type { BizLocation, BizOverview } from "@/lib/bizFlowLogistics";

const regions: Record<string, string> = { SZ: "South", NZ: "North", WZ: "West", EZ: "East", SR: "Srinagar", GAU: "Guwahati" };
const label = (value: string) => value.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

export function BizFlowMlbRates({ pricing, locations }: { pricing: NonNullable<BizOverview["pricing"]>; locations: BizLocation[] }) {
  const [pickupCode, setPickupCode] = useState(""), [serviceCode, setServiceCode] = useState(""), [laneCode, setLaneCode] = useState("");
  const pickup = pricing.pickups.find(p => p.code === pickupCode) ?? pricing.pickups[0];
  const card = pricing.cards.find(c => c.zone === pickup?.zone);
  const service = card?.services.find(s => s.service === serviceCode) ?? card?.services[0];
  const lanes = [...new Set(service?.rows.map(r => r.lane) ?? [])].sort();
  const lane = lanes.includes(laneCode) ? laneCode : lanes[0];
  const rows = service?.rows.filter(r => r.lane === lane).sort((a, b) => a.minWeightKg - b.minWeightKg || a.maxWeightKg - b.maxWeightKg) ?? [];
  const select = "mt-1 w-full rounded-md border border-border bg-bg p-2 text-sm text-text";
  return <section className="space-y-3 rounded-md border border-border bg-bg-raised p-4">
    <h2 className="font-semibold">MLB B2B rates</h2>
    {pricing.pickups.length > 1 && <label className="block text-sm">Pickup location<select className={select} value={pickup?.code ?? ""}
      onChange={e => { setPickupCode(e.target.value); setServiceCode(""); setLaneCode(""); }}>
      {pricing.pickups.map(p => <option key={p.code} value={p.code}>{locations.find(l => l.code === p.code)?.name ?? p.code} · {p.pincode}</option>)}
    </select></label>}
    {pickup?.zone && card ? <>
      <p className="text-sm">Pickup region · {regions[pickup.zone] ?? pickup.zone} · {pickup.pincode}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Service<select className={select} value={service?.service ?? ""}
          onChange={e => { setServiceCode(e.target.value); setLaneCode(""); }}>
          {card.services.map(s => <option key={s.service} value={s.service}>{label(s.service)}</option>)}</select></label>
        <label className="text-sm">Delivery category<select className={select} value={lane ?? ""} onChange={e => setLaneCode(e.target.value)}>
          {lanes.map(l => <option key={l} value={l}>{label(l)}</option>)}</select></label>
      </div>
      {rows.length ? <table className="w-full text-left text-sm"><thead><tr className="border-b border-border">
        <th className="p-2">Weight</th><th className="p-2">Our rate before GST</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={`${r.minWeightKg}-${r.maxWeightKg}-${r.weightBasis}-${i}`} className="border-b border-border">
          <td className="p-2">{r.weightBasis === "ADDITIONAL_500G" ? "Each additional 500 g" : `${r.minWeightKg}–${r.maxWeightKg} kg`}</td>
          <td className="p-2 font-semibold">₹{r.sellRate.toFixed(2)} {r.weightBasis === "FLAT" ? "per shipment" : r.weightBasis === "ADDITIONAL_500G" ? "per 500 g" : "per kg"}</td>
        </tr>)}</tbody></table> : <p className="text-sm">No rates are available for this selection.</p>}
    </> : <p className="text-sm">Rates for this pickup region are awaiting confirmation from AN Logistics.</p>}
    <p className="text-sm text-text-muted">Applicable GST, selected insurance and approved additional charges are included later in the confirmed charges.</p>
    <p className="text-sm font-medium">For actual pricing or a better business-specific offer, contact AN Logistics with your business details, pickup locations, expected shipment volume and requirements.</p>
  </section>;
}

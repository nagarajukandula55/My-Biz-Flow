"use client";
import { useState } from "react";

export function PackageMeasurementsFields() {
  const [values, setValues] = useState({ weightKg: "", lengthCm: "", breadthCm: "", heightCm: "" });
  const fields = [["weightKg", "Packed weight (kg)", 1000], ["lengthCm", "Length (cm)", 500], ["breadthCm", "Breadth (cm)", 500], ["heightCm", "Height (cm)", 500]] as const;
  const volume = Number(values.lengthCm) * Number(values.breadthCm) * Number(values.heightCm);
  const complete = Number(values.weightKg) > 0 && volume > 0;
  const air = volume / 5000, surface = volume / 4750;
  return <fieldset className="space-y-2"><legend className="font-semibold">Packed package measurements</legend>
    <div className="grid gap-2 sm:grid-cols-2">{fields.map(([name, label, max]) => <label key={name} className="text-sm">{label}
      <input className="mt-1 w-full rounded-md border border-border bg-bg p-2" name={name} type="number" min="0.01" max={max} step="0.01" required value={values[name]}
        onChange={e => setValues({ ...values, [name]: e.target.value })}/></label>)}</div>
    <p className="text-sm text-text-muted">Chargeable weight is the greater of packed weight and volumetric weight. DTDC uses L × B × H / 5,000 for Express/Air and / 4,750 for Surface. Final service and weight slabs are confirmed by AN Logistics.</p>
    {complete && <div className="text-sm"><p>Express/Air volumetric {air.toFixed(3)} kg · Chargeable {Math.max(Number(values.weightKg), air).toFixed(3)} kg</p>
      <p>Surface volumetric {surface.toFixed(3)} kg · Chargeable {Math.max(Number(values.weightKg), surface).toFixed(3)} kg</p></div>}
  </fieldset>;
}

"use client";
import { useState } from "react";
import type { BizLocation } from "@/lib/bizFlowLogistics";

export function ShipmentRouteFields({ locations }: { locations: BizLocation[] }) {
  const [pickup, setPickup] = useState(""), [delivery, setDelivery] = useState("");
  const input = "mt-1 w-full rounded-md border border-border bg-bg p-2 text-sm";
  return <div className="space-y-3">
    {(["pickup", "delivery"] as const).map(kind => {
      const isPickup = kind === "pickup", code = isPickup ? pickup : delivery;
      const options = locations.filter(l => isPickup ? l.pickupEnabled : l.deliveryEnabled);
      const selected = options.find(l => l.code === code);
      return <fieldset key={kind} className="space-y-2 rounded-md border border-border p-3"><legend className="px-1 font-semibold">{isPickup ? "Pickup" : "Delivery"}</legend>
        <label className="block text-sm">Saved location<select className={input} name={kind + "Code"} required value={code} onChange={e => (isPickup ? setPickup : setDelivery)(e.target.value)}>
          <option value="">Select location</option>{options.map(l => <option key={l.code} value={l.code}>{l.locationId || l.code} · {l.name}</option>)}</select></label>
        {selected && <p className="text-sm">{selected.address}, {selected.city} {selected.pincode}</p>}
        <div key={code} className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm">Contact name<input className={input} name={kind + "ContactName"} defaultValue={selected?.contactName ?? ""} required maxLength={100}/></label>
          <label className="text-sm">Mobile number<input className={input} name={kind + "ContactPhone"} defaultValue={selected?.contactPhone ?? ""} required pattern={"(\\+91)?[6-9][0-9]{9}"} type="tel"/></label>
        </div>
      </fieldset>;
    })}
    <label className="block text-sm">Preferred pickup date<input className={input} type="date" name="pickupDate" required/></label>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-sm">Invoice number (if applicable)<input className={input} name="invoiceNumber" maxLength={100}/></label>
      <label className="text-sm">E-way bill number (if applicable)<input className={input} name="ewayBill" pattern="[0-9]{12}" maxLength={12}/></label>
    </div>
  </div>;
}

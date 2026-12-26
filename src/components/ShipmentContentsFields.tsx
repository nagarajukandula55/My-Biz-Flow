"use client";
import { useState } from "react";

export function ShipmentContentsFields() {
  const [items, setItems] = useState([{ name: "", quantity: 1 }]);
  const [value, setValue] = useState("");
  const [insurance, setInsurance] = useState("");
  const input = "mt-1 w-full rounded-md border border-border bg-bg p-2 text-sm text-text";
  const validValue = /^\d{1,8}(?:\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= 10000000;
  const premium = validValue ? Math.round(Math.round(Number(value) * 100) / 40) / 100 : 0;
  return <fieldset className="space-y-3 rounded-md border border-border p-3"><legend className="px-1 font-semibold">Shipment contents and insurance</legend>
    <input type="hidden" name="packedItems" value={JSON.stringify(items)}/>
    {items.map((item, index) => <div key={index} className="flex items-end gap-2">
      <label className="flex-1 text-sm">Item description<input className={input} required maxLength={160} value={item.name}
        onChange={e => setItems(items.map((v, i) => i === index ? { ...v, name: e.target.value } : v))}/></label>
      <label className="w-24 text-sm">Quantity<input className={input} type="number" min="1" max="100000" step="1" required value={item.quantity}
        onChange={e => setItems(items.map((v, i) => i === index ? { ...v, quantity: Number(e.target.value) } : v))}/></label>
      {items.length > 1 && <button type="button" className="btn-outline" onClick={() => setItems(items.filter((_, i) => i !== index))}>Remove</button>}
    </div>)}
    <button type="button" className="btn-outline" disabled={items.length >= 50} onClick={() => setItems([...items, { name: "", quantity: 1 }])}>Add item</button>
    <label className="block text-sm">Declared shipment value ₹<input className={input} name="declaredValue" type="number" min="0.01" max="10000000" step="0.01" required value={value} onChange={e => setValue(e.target.value)}/></label>
    <label className="block text-sm">Insurance required?<select className={input} name="insuranceRequired" required value={insurance} onChange={e => setInsurance(e.target.value)}>
      <option value="">Select yes or no</option><option value="yes">Yes, 2.5% of declared value</option><option value="no">No insurance</option>
    </select></label>
    <p className="text-sm text-text-muted">Insurance premium {insurance === "yes" && validValue ? `₹${premium.toFixed(2)}` : insurance === "no" ? "₹0.00" : "will be calculated from the declared value."}</p>
  </fieldset>;
}

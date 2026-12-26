"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { bizFlowAction } from "@/lib/bizFlowLogisticsActions";
import type { BizLocation, BizOverview } from "@/lib/bizFlowLogistics";
import { BizFlowRateCards } from "@/components/BizFlowRateCards";

const input = "mt-1 w-full rounded-md border border-border bg-bg p-2 text-sm text-text";
function Field({ name, label, value = "", type = "text", required = true, pattern }: { name: string; label: string; value?: string; type?: string; required?: boolean; pattern?: string }) {
  return <label className="block text-sm text-text">{label}<input className={input} name={name} type={type} defaultValue={value} required={required} pattern={pattern}/></label>;
}
function LocationFields({ prefix, label, code, address = "", city = "", pincode = "" }: { prefix: string; label: string; code: string; address?: string; city?: string; pincode?: string }) {
  return <fieldset className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2"><legend className="px-1 font-semibold">{label}</legend>
    <Field name={prefix + "Code"} label="Location code" value={code} pattern="[A-Za-z0-9_-]{1,32}"/>
    <Field name={prefix + "Name"} label="Location name" value={label}/>
    <Field name={prefix + "Address"} label="Street address" value={address}/><Field name={prefix + "City"} label="City" value={city}/>
    <Field name={prefix + "Pincode"} label="Six-digit pincode" value={pincode} pattern="[1-9][0-9]{5}"/>
    <Field name={prefix + "Contact"} label="Contact name (optional)" required={false}/><Field name={prefix + "Phone"} label="Contact phone (optional)" type="tel" required={false}/>
  </fieldset>;
}
function ActionForm({ partnerId, operation, children, label }: { partnerId: string; operation: "activate" | "location" | "booking"; children: React.ReactNode; label: string }) {
  const router = useRouter(), [pending, setPending] = useState(false), [message, setMessage] = useState(""), [ok, setOk] = useState(false);
  const externalRef = useRef("");
  return <form className="space-y-3" onSubmit={async e => {
    e.preventDefault();
    if (pending) return;
    const element = e.currentTarget, data = new FormData(element);
    if (operation === "booking") {
      if (!externalRef.current) externalRef.current = crypto.randomUUID();
      data.set("externalRef", externalRef.current);
    }
    setPending(true);
    try {
        const result = await bizFlowAction(partnerId, operation, data);
        setMessage(result.message); setOk(result.ok);
        if (result.ok) { externalRef.current = ""; if (operation === "booking") element.reset(); router.refresh(); }
    } catch { setMessage("Request failed. Retry with the same form."); setOk(false); }
    finally { setPending(false); }
  }}>
    {children}<button className="btn-primary" disabled={pending}>{pending ? "Sending…" : label}</button>
    {message && <p role="status" className={ok ? "text-sm text-success" : "text-sm text-danger"}>{message}</p>}
  </form>;
}
type Profile = { businessName: string; businessEmail: string; businessContact: string; addressLine: string; city: string; pincode: string; gstin: string | null };
export function BizFlowLogistics({ partnerId, profile, overview }: { partnerId: string; profile: Profile; overview: BizOverview }) {
  const section = "rounded-md border border-border bg-bg-raised p-4 space-y-3";
  const locations: BizLocation[] = overview.locations ?? [];
  return <div className="mx-auto max-w-4xl space-y-4 p-4">
    <header><h1 className="font-display text-xl font-bold">AN Logistics</h1><p className="text-sm text-text-muted">Request service, manage locations and view bookings, documents and invoices.</p></header>
    <section className={section}><h2 className="font-semibold">Service status · {overview.status.replaceAll("_", " ")}</h2>
      {overview.status === "PENDING" && <p>AN Logistics is reviewing your request and commercial terms.</p>}
      {overview.status === "DISABLED" && <p>Contact AN Logistics to restore access.</p>}
      {overview.status === "NOT_CONFIGURED" && <ActionForm partnerId={partnerId} operation="activate" label="Request activation">
        <Field name="businessName" label="Legal / billing business name" value={profile.businessName}/>
        <Field name="contactEmail" label="Contact email" type="email" value={profile.businessEmail}/>
        <Field name="contactPhone" label="Contact phone" type="tel" value={profile.businessContact}/>
        <Field name="billingAddress" label="Billing address" value={[profile.addressLine, profile.city, profile.pincode].filter(Boolean).join(", ")}/>
        <Field name="gstin" label="GSTIN (if applicable)" value={profile.gstin ?? ""} required={false}/>
        <LocationFields prefix="pickup" label="Pickup location" code="PICKUP" address={profile.addressLine} city={profile.city} pincode={profile.pincode}/>
        <LocationFields prefix="delivery" label="Delivery location" code="DELIVERY"/>
        <label className="block text-sm"><input type="checkbox" name="consent" value="yes" required/> Share these details with AN Logistics for service review.</label>
      </ActionForm>}
    </section>
    {overview.pricing && <BizFlowRateCards pricing={overview.pricing}/>}
    {overview.status === "ACTIVE" && <>
      {overview.rate && <section className={section}><h2 className="font-semibold">Agreed billing terms</h2>
        <p className="text-sm">Tax {overview.rate.taxBasisPoints == null ? "Pending" : overview.rate.taxBasisPoints / 100 + "%"} · Payment terms {overview.rate.paymentDays ?? "Pending"} days</p>
        <p className="text-sm text-text-muted">Chargeable weight uses the larger of actual and volumetric weight with a 5,000 cm³/kg divisor.</p></section>}
      <section className={section}><h2 className="font-semibold">Saved locations</h2>
        {locations.map(l => <p key={l.code} className="text-sm">{l.code} · {l.name} · {l.address}, {l.city} {l.pincode} · {l.pickupEnabled ? "Pickup " : ""}{l.deliveryEnabled ? "Delivery" : ""}</p>)}
        <details><summary className="cursor-pointer">Add or update a location</summary><ActionForm partnerId={partnerId} operation="location" label="Save location">
          <LocationFields prefix="loc" label="Location" code=""/>
          <label><input type="checkbox" name="pickup" value="yes"/> Pickup</label> <label><input type="checkbox" name="delivery" value="yes"/> Delivery</label>
          <p className="text-sm text-text-muted">An existing code updates that saved location.</p>
        </ActionForm></details>
      </section>
      <section className={section}><h2 className="font-semibold">Request a booking</h2><ActionForm partnerId={partnerId} operation="booking" label="Send booking request">
        {(["pickupCode", "deliveryCode"] as const).map((name, i) => <label key={name} className="block text-sm">{i ? "Delivery" : "Pickup"}<select name={name} className={input} required><option value="">Select location</option>
          {locations.filter(l => i ? l.deliveryEnabled : l.pickupEnabled).map(l => <option key={l.code} value={l.code}>{l.code} · {l.name}</option>)}</select></label>)}
        <div className="grid gap-2 sm:grid-cols-2">{([["weightKg","Weight (kg)",1000],["lengthCm","Length (cm)",500],["breadthCm","Breadth (cm)",500],["heightCm","Height (cm)",500]] as const).map(([name,label,max]) =>
          <label key={name} className="text-sm">{label}<input className={input} type="number" name={name} min="0.01" max={max} step="0.01" required/></label>)}</div>
        <label className="block text-sm">Shipment details<textarea className={input} name="details" minLength={10} maxLength={5000} required placeholder="Contents, package count and pickup instructions"/></label>
      </ActionForm></section>
      <section className={section}><h2 className="font-semibold">Bookings and documents</h2>
        {!overview.requests?.length && <p className="text-sm">No booking requests yet.</p>}
        {overview.requests?.map(r => <div key={r.id} className="border-t border-border py-2 text-sm"><p>{r.status} · {r.awb ?? "AWB pending"} {r.tracking && `· ${r.tracking}`}</p>
          {r.documents.map(d => <a key={d.id} className="block text-accent underline" href={`/api/partner/${encodeURIComponent(partnerId)}/an-logistics/documents/${encodeURIComponent(d.id)}`}>{d.name}</a>)}</div>)}
      </section>
      <section className={section}><h2 className="font-semibold">Invoices</h2>{!overview.invoices?.length && <p className="text-sm">No issued invoices.</p>}
        {overview.invoices?.map(i => <p key={i.id} className="text-sm"><a className="text-accent underline" href={`/partner/${encodeURIComponent(partnerId)}/settings/an-logistics/invoices/${encodeURIComponent(i.id)}`}>{i.number}</a> · {i.status} · ₹{(i.totalPaisa / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}{i.dueAt && ` · Due ${i.dueAt.slice(0,10)}`}</p>)}
      </section>
    </>}
  </div>;
}

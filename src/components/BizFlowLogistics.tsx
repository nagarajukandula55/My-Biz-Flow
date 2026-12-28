"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/NoPrefetchLink";
import { bizFlowAction } from "@/lib/bizFlowLogisticsActions";
import type { BizLocation, BizOverview } from "@/lib/bizFlowLogistics";
import { ShipmentContentsFields } from "@/components/ShipmentContentsFields";
import { DtdcShippingGuide } from "@/components/DtdcShippingGuide";
import { ShipmentBoxesFields } from "@/components/ShipmentBoxesFields";
import { ShipmentRouteFields } from "@/components/ShipmentRouteFields";
import { BizFlowMlbRates } from "@/components/BizFlowMlbRates";
import { ApprovedShipmentCharges } from "@/components/ApprovedShipmentCharges";
import { BizFlowTelegramConnection } from "@/components/BizFlowTelegramConnection";

const input = "mt-1 w-full rounded-md border border-border bg-bg p-2 text-sm text-text";
function Field({ name, label, value = "", type = "text", required = true, pattern }: { name: string; label: string; value?: string; type?: string; required?: boolean; pattern?: string }) {
  return <label className="block text-sm text-text">{label}<input className={input} name={name} type={type} defaultValue={value} required={required} pattern={pattern}/></label>;
}
function LocationFields({ prefix, label, code, address = "", city = "", state = "", pincode = "" }: { prefix: string; label: string; code: string; address?: string; city?: string; state?: string; pincode?: string }) {
  return <fieldset className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2"><legend className="px-1 font-semibold">{label}</legend>
    <Field name={prefix + "Code"} label="Location code" value={code} pattern="[A-Za-z0-9_-]{1,32}"/>
    <Field name={prefix + "Name"} label="Location name" value={label}/>
    <Field name={prefix + "Address"} label="Street address" value={address}/><Field name={prefix + "City"} label="City" value={city}/>
    <Field name={prefix + "State"} label="State" value={state}/>
    <Field name={prefix + "Pincode"} label="Six-digit pincode" value={pincode} pattern="[1-9][0-9]{5}"/>
    <Field name={prefix + "Contact"} label="Contact name (optional)" required={false}/><Field name={prefix + "Phone"} label="Contact phone (optional)" type="tel" required={false}/>
  </fieldset>;
}
function ActionForm({ partnerId, operation, children, label }: { partnerId: string; operation: "activate" | "location" | "booking"; children: React.ReactNode; label: string }) {
  const router = useRouter(), [pending, setPending] = useState(false), [message, setMessage] = useState(""), [ok, setOk] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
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
        if (result.ok) { externalRef.current = ""; if (operation === "booking") { element.reset(); setFormVersion(v => v + 1); } router.refresh(); }
    } catch { setMessage("Request failed. Retry with the same form."); setOk(false); }
    finally { setPending(false); }
  }}>
    <div key={formVersion} className="space-y-3">{children}</div>
    <button type="submit" className="btn-accent" disabled={pending}>{pending ? "Sending…" : label}</button>
    {message && <p role="status" className={ok ? "text-sm text-success" : "text-sm text-danger"}>{message}</p>}
  </form>;
}
type Profile = { businessName: string; businessEmail: string; businessContact: string; addressLine: string; city: string; state: string; pincode: string; gstin: string | null };
export function BizFlowLogistics({ partnerId, profile, overview, mode, searchedAwb }: { partnerId: string; profile: Profile; overview: BizOverview; mode: "service" | "settings"; searchedAwb?: string }) {
  const section = "rounded-md border border-border bg-bg-raised p-4 space-y-3";
  const locations: BizLocation[] = overview.locations ?? [];
  return <div className="mx-auto max-w-4xl space-y-4 p-4">
    <header className="space-y-3"><h1 className="font-display text-xl font-bold">{mode === "settings" ? "AN Logistics settings" : "AN Logistics"}</h1>
      <p className="text-sm text-text-muted">{mode === "settings" ? "Configure your account and saved pickup and delivery locations." : "Request shipments and view tracking, documents and invoices."}</p>
      {mode === "service" && overview.status === "ACTIVE" && <nav aria-label="Logistics actions" className="flex flex-wrap gap-2">
        <a className="btn-accent" href="#request-booking">Request a booking</a>
        <a className="btn-outline" href="#shipments">Tracking &amp; documents</a>
        <a className="btn-outline" href="#invoices">Invoices</a>
      </nav>}
    </header>
    {((mode === "settings" && overview.status === "NOT_CONFIGURED") || mode === "service") && <div className="space-y-3">
      <details className={section}><summary className="cursor-pointer font-semibold">How shipping charges work</summary>
        <p className="text-sm">Freight depends on the pickup and delivery locations, service and chargeable weight. Chargeable weight is the greater of packed weight and L × B × H in cm divided by 5,000 for Express/Air or 4,750 for Surface.</p>
        <p className="text-sm">Express uses weight slabs and additional 500 g units. Cargo uses per-kg slabs, rounded up to whole kg with the applicable minimum. Freight rates exclude GST. Optional insurance costs 2.5% of declared value. Applicable GST is shown separately on approved charges. Remote-area, return or other charges may apply after confirmation. Carrier remeasurement may change the charge.</p>
        <p className="text-sm">Instant accounts pay each approved consignment before booking. Periodic accounts receive invoices for delivered shipments in their billing period.</p>
      </details>
    </div>}
    <section className={section}><h2 className="font-semibold">Service status · {{ NOT_CONFIGURED: "Not set up", PENDING: "Awaiting approval", ACTIVE: "Active", DISABLED: "Disabled" }[overview.status]}</h2>
      {overview.logisticsId && <p className="text-sm">Logistics ID · {overview.logisticsId}</p>}
      {overview.status === "ACTIVE" && overview.billing && <div className="text-sm"><h3 className="font-semibold">Billing details from AN Logistics</h3>
        <p>{overview.billing.name}</p><p>{overview.billing.address} · {overview.billing.state}</p>
        <p>{overview.billing.email} {overview.billing.phone && `· ${overview.billing.phone}`}</p><p>{overview.billing.gstin ? `GSTIN ${overview.billing.gstin}` : "Unregistered for GST"}</p></div>}
      {overview.status === "PENDING" && <p>AN Logistics is reviewing your request and commercial terms.</p>}
      {overview.status === "DISABLED" && <p>Contact AN Logistics to restore access.</p>}
      {overview.status === "NOT_CONFIGURED" && mode === "service" && <div><p>Set up your business and locations to request activation.</p>
        <Link className="btn-accent mt-2" href={`/partner/${partnerId}/settings/an-logistics`}>Set up AN Logistics</Link></div>}
      {overview.status === "NOT_CONFIGURED" && mode === "settings" && <ActionForm partnerId={partnerId} operation="activate" label="Request activation">
        <Field name="logisticsId" label="Existing AN Logistics ID (only if already registered)" required={false} pattern="ANL[0-9]{4,8}"/>
        <p className="text-sm">Leave the ID blank for a new registration. Existing IDs are linked only after AN Logistics verifies ownership.</p>
        <Field name="businessName" label="Legal / billing business name" value={profile.businessName}/>
        <Field name="contactEmail" label="Contact email" type="email" value={profile.businessEmail}/>
        <Field name="billingEmail" label="Billing email" type="email" value={profile.businessEmail}/>
        <Field name="contactPhone" label="Contact phone" type="tel" value={profile.businessContact}/>
        <Field name="billingAddress" label="Billing address" value={[profile.addressLine, profile.city, profile.pincode].filter(Boolean).join(", ")}/>
        <Field name="billingStateCode" label="Billing GST state code (2 digits)" value={profile.gstin?.slice(0, 2) ?? ""}/>
        <label className="block text-sm">GST registration<select className="input" name="registrationType" required defaultValue=""><option value="">Select</option><option value="registered">Registered</option><option value="unregistered">Unregistered</option></select></label>
        <Field name="gstin" label="GSTIN (if applicable)" value={profile.gstin ?? ""} required={false}/>
        <LocationFields prefix="pickup" label="Pickup location" code="PICKUP" address={profile.addressLine} city={profile.city} state={profile.state} pincode={profile.pincode}/>
        <LocationFields prefix="delivery" label="Delivery location" code="DELIVERY"/>
        <label className="block text-sm"><input type="checkbox" name="consent" value="yes" required/> Share these details with AN Logistics for service review.</label>
      </ActionForm>}
    </section>
    {mode === "service" && overview.pricing && <BizFlowMlbRates pricing={overview.pricing} locations={locations}/>}
    {overview.status === "ACTIVE" && mode === "settings" && <section className={section}><h2 className="font-semibold">Saved locations</h2>
      {locations.map(l => <p key={l.code} className="text-sm">{l.locationId && `${l.locationId} · `}{l.code} · {l.name} · {l.address}, {l.city} {l.pincode} · {l.pickupEnabled ? "Pickup " : ""}{l.deliveryEnabled ? "Delivery" : ""}</p>)}
      <details><summary className="cursor-pointer">Add or update a location</summary><ActionForm partnerId={partnerId} operation="location" label="Save location">
        <LocationFields prefix="loc" label="Location" code=""/>
        <label><input type="checkbox" name="pickup" value="yes"/> Pickup</label> <label><input type="checkbox" name="delivery" value="yes"/> Delivery</label>
        <p className="text-sm text-text-muted">An existing code updates that saved location.</p>
      </ActionForm></details></section>}
    {overview.status === "ACTIVE" && mode === "service" && <>
      {!!overview.agreements?.length && <section className={section}><h2 className="font-semibold">Agreements</h2>
        {overview.agreements.map(a => <p key={a.id} className="text-sm">{a.title} · {a.status === "SIGNED" ? "Signed" : "Awaiting signing"}
          {a.status === "SENT" && <span className="ml-3">{a.embeddedClient ? "Use the AN Logistics portal to sign." : "Use the Zoho Sign email invitation."}</span>}
          {a.status === "SIGNED" && <a className="ml-3 text-accent underline" href={`/api/partner/${partnerId}/an-logistics/agreements/${a.id}`}>Download signed PDF</a>}</p>)}
      </section>}
      <section className={section}><h2 className="font-semibold">Telegram connections</h2>
        <p className="text-sm">The main chat covers the account. Location chats cover shipments involving that location.</p>
        <BizFlowTelegramConnection partnerId={partnerId} linked={Boolean(overview.telegramLinked)}/>
        {locations.filter(l => l.locationId).map(l => <BizFlowTelegramConnection key={l.locationId} partnerId={partnerId} locationId={l.locationId}
          linked={Boolean(l.telegramLinked)} title={`${l.locationId} · ${l.name}`}/>)}
      </section>
      {overview.rate && <section className={section}><h2 className="font-semibold">Agreed billing terms</h2>
        <p className="text-sm">{overview.rate.billingCycle === "PER_SHIPMENT" ? "Instant per consignment · payment required before booking" :
          `${overview.rate.billingCycle === "FORTNIGHTLY" ? "Fortnightly" : "Monthly"} · payment terms ${overview.rate.paymentDays ?? "Pending"} days`}</p>
        <p className="text-sm text-text-muted">Chargeable weight uses the larger of actual and volumetric weight.</p></section>}
      <section id="request-booking" className={section}><h2 className="font-semibold">Request a booking</h2><ActionForm partnerId={partnerId} operation="booking" label="Send booking request">
        <ShipmentRouteFields locations={locations}/>
        <p className="text-sm text-text-muted">Submit one non-COD shipment per request. Contact AN Logistics for COD or special handling.</p>
        <ShipmentBoxesFields/>
        <ShipmentContentsFields/>
        <label className="block text-sm">Shipment details<textarea className={input} name="details" minLength={10} maxLength={5000} required placeholder="Contents, package count and pickup instructions"/></label>
        <DtdcShippingGuide declaration/>
      </ActionForm></section>
      <section className={section}><h2 className="font-semibold">Booking requests</h2>
        {!overview.requests?.length && <p className="text-sm">No booking requests yet.</p>}
        {overview.requests?.map(r => <div key={r.id} className="border-t border-border py-2 text-sm"><p>{r.status} · {r.awb ?? "AWB pending"} {r.tracking && `· ${r.tracking}`}</p>
          {r.payment && <div>{r.payment.status === "PAID" ? <p>Payment verified</p> : <p>Payment required before booking</p>}
            <Link className="text-accent underline" href={`/partner/${partnerId}/logistics-service/invoices/${r.payment.id}`}>View invoice{r.payment.status === "ISSUED" ? " and pay" : ""}</Link></div>}
            {r.boxes?.map((b, i) => <p key={i}>Box {i + 1} · {b.weightKg} kg · {b.lengthCm} × {b.breadthCm} × {b.heightCm} cm</p>)}
          {r.declaredValuePaisa != null && <p>Declared value ₹{(r.declaredValuePaisa / 100).toFixed(2)} · Insurance {r.insuranceRequired ? `₹${((r.insurancePremiumPaisa ?? 0) / 100).toFixed(2)}` : "No"}</p>}
          {r.packedItems?.map((item, i) => <p key={i}>{item.name} × {item.quantity}</p>)}
          {r.bookingMeta && <p>Pickup date {r.bookingMeta.pickupDate} · Recipient {r.bookingMeta.deliveryContactName}</p>}
          {r.approvedAmountPaisa != null && <ApprovedShipmentCharges amount={r.approvedAmountPaisa} insurance={r.approvedInsurancePaisa ?? 0}
            extras={r.approvedExtrasPaisa ?? 0} taxBasisPoints={r.approvedTaxBasisPoints}/>}
          {r.documents.map(d => <a key={d.id} className="block text-accent underline" href={`/api/partner/${encodeURIComponent(partnerId)}/an-logistics/documents/${encodeURIComponent(d.id)}`}>{d.name}</a>)}</div>)}
      </section>
      <section id="shipments" className={section}><h2 className="font-semibold">Shipments, tracking and documents</h2>
        <form className="flex gap-2" action={`/partner/${encodeURIComponent(partnerId)}/logistics-service`}><input className={input} name="awb" defaultValue={searchedAwb} placeholder="Search exact AWB" pattern="[A-Za-z0-9_-]{3,80}"/><button className="btn-outline">Search</button>
          {searchedAwb && <Link href={`/partner/${partnerId}/logistics-service`} className="btn-outline">Clear</Link>}</form>
        {!overview.shipments?.length && <p className="text-sm">No imported shipments yet.</p>}
        {overview.shipments?.map(s => <details key={s.id} id={`shipment-${s.id}`} open={!!searchedAwb} className="border-t border-border py-3 text-sm">
          <summary className="cursor-pointer font-semibold">{s.awb} · {s.status.replaceAll("_", " ")}</summary>
          <p>Booked {s.bookedAt.slice(0, 10)} · {s.destination}</p>
            {s.boxes?.length ? s.boxes.map((b, i) => <p key={i}>Box {i + 1} · {b.weightKg} kg · {b.lengthCm} × {b.breadthCm} × {b.heightCm} cm</p>) :
              s.weightKg != null && <p>Weight {s.weightKg} kg · {s.lengthCm} × {s.breadthCm} × {s.heightCm} cm</p>}
          <h3 className="mt-2 font-semibold">Tracking history</h3>{s.events.length ? s.events.map((e, i) => <p key={`${e.eventAt}-${e.status}-${i}`}>
            {new Date(e.eventAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} · {e.status.replaceAll("_", " ")}{e.note && ` · ${e.note}`}</p>) : <p>Awaiting tracking updates.</p>}
          <h3 className="mt-2 font-semibold">Documents</h3>{s.documents.length ? s.documents.map(d => <a key={d.id} className="block text-accent underline"
            href={`/api/partner/${encodeURIComponent(partnerId)}/an-logistics/documents/${encodeURIComponent(d.id)}`}>{d.name}</a>) : <p>No documents shared yet.</p>}
        </details>)}
      </section>
      <section id="invoices" className={section}><h2 className="font-semibold">Invoices</h2>{!overview.invoices?.length && <p className="text-sm">No issued invoices.</p>}
        {overview.invoices?.map(i => <p key={i.id} className="text-sm"><a className="text-accent underline" href={`/partner/${encodeURIComponent(partnerId)}/logistics-service/invoices/${encodeURIComponent(i.id)}`}>{i.number}</a> · {i.status} · ₹{(i.totalPaisa / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}{i.dueAt && ` · Due ${i.dueAt.slice(0,10)}`}</p>)}
      </section>
    </>}
  </div>;
}

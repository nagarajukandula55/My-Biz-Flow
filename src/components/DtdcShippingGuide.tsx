export function DtdcShippingGuide({ declaration = false }: { declaration?: boolean }) {
  return <section className="space-y-2 rounded-md border border-border p-3 text-sm">
    <h3 className="font-semibold">Shipping restrictions</h3>
    <p>Do not submit prohibited goods. DTDC lists categories including alcohol, tobacco, drugs, poisonous goods, live animals, raw animal skins or furs, antiques over 100 years old and activated SIM cards. Dangerous goods and other restricted items require review.</p>
    <p>If you are unsure about liquids, batteries, valuables, perishables or any regulated item, contact AN Logistics before booking. Pack eligible goods securely and declare the contents accurately.</p>
    <a className="text-accent underline" href="https://www.dtdc.com/support-service-guide/" target="_blank" rel="noreferrer">Read DTDC’s current restrictions and weight rules</a>
    {declaration && <label className="block"><input type="checkbox" name="restrictedGoodsClear" value="yes" required/> I confirm the shipment contains no prohibited goods, the contents are accurate and required transport documents are available.</label>}
  </section>;
}

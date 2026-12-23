import { AppShell } from "@/components/AppShell";
import { InteriorBoqEditor } from "../InteriorBoqEditor";
import { createInteriorProjectAction } from "../actions";
import { listBusinessRecords } from "@/lib/businessRecords";
import { registerPage } from "@/lib/designer/registry";

registerPage({ id: "interior-design.create", moduleSlug: "interior-design", title: "Interior Design — New Project / BOQ", path: "/partner/[partnerId]/interior-design/new", kind: "form", superAdminOnly: false, customizableRegions: [], explanation: "Creates a project and measurement-led BOQ. BOQ lines are stored with material, quantity, unit, unit price and wastage.", sourceFile: "src/app/partner/[partnerId]/interior-design/new/page.tsx" });

export default async function InteriorDesignNewPage({ params: requestParams }: { params: Promise<{ partnerId: string }> }) {
  const params = await requestParams;
 const action = createInteriorProjectAction.bind(null, params.partnerId); const materials = (await listBusinessRecords(params.partnerId, "inventory-bom")).filter((m) => String(m.status ?? "Active") !== "Inactive").map((m) => ({ id: String(m.id), label: String(m.description ?? m.id), unit: String(m.uom ?? "pcs"), rate: Number(m.rate ?? 0) })); return <AppShell topbarTitle="New Interior Project"><div className="mbf-page p-6"><h1 className="font-display text-lg font-bold text-text">New Project / BOQ</h1><p className="my-2 text-sm text-text-muted">Enter the project scope and measured material requirements.</p><form action={action} className="max-w-4xl space-y-5"><div className="grid gap-4 sm:grid-cols-2"><Field name="projectName" label="Project name" required /><Field name="customer" label="Customer" required /><Field name="site" label="Site / address" required /><Field name="room" label="Room / area" /><Field name="measurementNotes" label="Measurement notes" textarea /><Field name="notes" label="Notes" textarea /></div><InteriorBoqEditor materials={materials} /><button type="submit" className="btn-accent">Save Project / BOQ</button></form></div></AppShell>; }

function Field({ name, label, required, textarea }: { name: string; label: string; required?: boolean; textarea?: boolean }) { const common = { name, required, className: "mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text outline-none focus:border-accent" }; return <label className="block text-sm text-text"><span className="font-semibold">{label}</span>{textarea ? <textarea {...common} rows={3} /> : <input {...common} />}</label>; }

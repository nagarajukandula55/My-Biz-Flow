"use server";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { bizFlowFetch, type BizLocation } from "@/lib/bizFlowLogistics";
import { revalidatePath } from "next/cache";
import { getPartner } from "@/lib/partnerData";

function value(form: FormData, key: string) { return String(form.get(key) || "").trim(); }
function location(form: FormData, prefix: string, pickupEnabled: boolean, deliveryEnabled: boolean): BizLocation {
  return { code: value(form, prefix + "Code"), name: value(form, prefix + "Name"), address: value(form, prefix + "Address"),
    city: value(form, prefix + "City"), pincode: value(form, prefix + "Pincode"), contactName: value(form, prefix + "Contact"),
    contactPhone: value(form, prefix + "Phone"), pickupEnabled, deliveryEnabled };
}
export async function bizFlowAction(partnerId: string, operation: "activate" | "location" | "booking", form: FormData) {
  await requireSessionPartnerId(partnerId);
  const partner = await getPartner(partnerId);
  if (partner?.status !== "Active") return { ok: false, message: "An active partner account is required." };
  try {
    if (operation === "activate") {
      if (value(form, "consent") !== "yes") throw new Error("Confirm sharing business details.");
      await bizFlowFetch("activate", partnerId, { businessName: value(form, "businessName"), contactEmail: value(form, "contactEmail"),
        contactPhone: value(form, "contactPhone"), billingAddress: value(form, "billingAddress"), gstin: value(form, "gstin"),
        locations: [location(form, "pickup", true, false), location(form, "delivery", false, true)] });
    } else if (operation === "location") {
      await bizFlowFetch("location", partnerId, { location: location(form, "loc", form.get("pickup") === "yes", form.get("delivery") === "yes") });
    } else if (operation === "booking") {
      await bizFlowFetch("booking", partnerId, { externalRef: value(form, "externalRef"), pickupCode: value(form, "pickupCode"),
        deliveryCode: value(form, "deliveryCode"), details: value(form, "details"), weightKg: Number(value(form, "weightKg")),
        lengthCm: Number(value(form, "lengthCm")), breadthCm: Number(value(form, "breadthCm")), heightCm: Number(value(form, "heightCm")) });
    } else throw new Error("Invalid operation.");
    revalidatePath(`/partner/${partnerId}/settings/an-logistics`);
    return { ok: true, message: operation === "activate" ? "Activation requested. AN Logistics will review it." : operation === "booking" ? "Booking request submitted." : "Location saved." };
  } catch (e) { return { ok: false, message: e instanceof Error ? e.message : "Request failed. Retry." }; }
}

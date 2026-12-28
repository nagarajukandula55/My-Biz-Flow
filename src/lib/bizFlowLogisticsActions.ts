"use server";
import { requireSessionPartnerId } from "@/lib/requirePartnerSession";
import { bizFlowFetch, type BizLocation } from "@/lib/bizFlowLogistics";
import { revalidatePath } from "next/cache";
import { getPartner } from "@/lib/partnerData";

export async function createBizFlowTelegramLink(partnerId: string, kind: "personal" | "group", locationId?: string) {
  await requireSessionPartnerId(partnerId);
  if ((await getPartner(partnerId))?.status !== "Active" || !["personal", "group"].includes(kind))
    return { ok: false, message: "An active partner account is required." };
  try {
    const response = await bizFlowFetch("telegram-link", partnerId, { kind, ...(locationId ? { locationId } : {}) });
    const data = await response.json() as { url?: string };
    if (!data.url || !/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?(start|startgroup)=managed(?:loc)?_[A-Za-z0-9_-]{32}$/.test(data.url))
      throw new Error("Telegram link is unavailable.");
    return { ok: true, url: data.url, message: "Open the link in Telegram to connect." };
  } catch { return { ok: false, message: "Telegram is unavailable. Contact AN Logistics." }; }
}
export async function disconnectBizFlowTelegram(partnerId: string, locationId?: string) {
  await requireSessionPartnerId(partnerId);
  if ((await getPartner(partnerId))?.status !== "Active") return { ok: false, message: "Active partner account required." };
  try {
    await bizFlowFetch("telegram-disconnect", partnerId, locationId ? { locationId } : {});
    revalidatePath(`/partner/${partnerId}/logistics-service`);
    return { ok: true, message: "Telegram chat disconnected." };
  } catch { return { ok: false, message: "Could not disconnect Telegram." }; }
}

function value(form: FormData, key: string) { return String(form.get(key) || "").trim(); }
function location(form: FormData, prefix: string, pickupEnabled: boolean, deliveryEnabled: boolean): BizLocation {
  return { code: value(form, prefix + "Code"), name: value(form, prefix + "Name"), address: value(form, prefix + "Address"),
    city: value(form, prefix + "City"), state: value(form, prefix + "State"), pincode: value(form, prefix + "Pincode"), contactName: value(form, prefix + "Contact"),
    contactPhone: value(form, prefix + "Phone"), pickupEnabled, deliveryEnabled };
}
export async function bizFlowAction(partnerId: string, operation: "activate" | "location" | "booking", form: FormData) {
  await requireSessionPartnerId(partnerId);
  const partner = await getPartner(partnerId);
  if (partner?.status !== "Active") return { ok: false, message: "An active partner account is required." };
  try {
    if (operation === "activate") {
      if (value(form, "consent") !== "yes") throw new Error("Confirm sharing business details.");
      const registration = value(form, "registrationType"), gstin = value(form, "gstin").toUpperCase();
      if (!["registered", "unregistered"].includes(registration) || (registration === "registered" && !gstin) || (registration === "unregistered" && gstin))
        throw new Error("Confirm GST registration and enter GSTIN only for a registered business.");
      await bizFlowFetch("activate", partnerId, { logisticsId: value(form, "logisticsId").toUpperCase(), billingEmail: value(form, "billingEmail"), businessName: value(form, "businessName"), contactEmail: value(form, "contactEmail"),
        contactPhone: value(form, "contactPhone"), billingAddress: value(form, "billingAddress"), billingStateCode: value(form, "billingStateCode"), gstin,
        locations: [location(form, "pickup", true, false), location(form, "delivery", false, true)] });
    } else if (operation === "location") {
      await bizFlowFetch("location", partnerId, { location: location(form, "loc", form.get("pickup") === "yes", form.get("delivery") === "yes") });
    } else if (operation === "booking") {
      if (form.get("restrictedGoodsClear") !== "yes") throw new Error("Confirm the shipment contains no prohibited goods.");
      const declared = value(form, "declaredValue"), insurance = value(form, "insuranceRequired");
      if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(declared) || !["yes", "no"].includes(insurance)) throw new Error("Enter the declared value and confirm insurance.");
      let packedItems: unknown;
      try { packedItems = JSON.parse(value(form, "packedItems")); } catch { throw new Error("Enter the packed items."); }
      let boxes: { weightKg: number; lengthCm: number; breadthCm: number; heightCm: number }[];
      try { boxes = JSON.parse(value(form, "boxes")); } catch { throw new Error("Enter measurements for every box."); }
      if (!Array.isArray(boxes) || !boxes.length) throw new Error("Enter measurements for every box.");
      await bizFlowFetch("booking", partnerId, { externalRef: value(form, "externalRef"), pickupCode: value(form, "pickupCode"),
        deliveryCode: value(form, "deliveryCode"), details: value(form, "details"), boxes,
        weightKg: boxes[0].weightKg, lengthCm: boxes[0].lengthCm, breadthCm: boxes[0].breadthCm, heightCm: boxes[0].heightCm,
        packedItems, declaredValuePaisa: Math.round(Number(declared) * 100), insuranceRequired: insurance === "yes", restrictedGoodsClear: true,
        bookingMeta: Object.fromEntries(["pickupContactName", "pickupContactPhone", "deliveryContactName", "deliveryContactPhone", "pickupDate", "invoiceNumber", "ewayBill"].map(key => [key, value(form, key)])),
        });
    } else throw new Error("Invalid operation.");
    revalidatePath(`/partner/${partnerId}/settings/an-logistics`);
    revalidatePath(`/partner/${partnerId}/logistics-service`);
    return { ok: true, message: operation === "activate" ? "Activation requested. AN Logistics will review it." : operation === "booking" ? "Booking request submitted." : "Location saved." };
  } catch (e) { return { ok: false, message: e instanceof Error ? e.message : "Request failed. Retry." }; }
}
export async function claimBizFlowPayment(partnerId: string, _: { ok: boolean; message?: string }, form: FormData) {
  await requireSessionPartnerId(partnerId);
  if ((await getPartner(partnerId))?.status !== "Active") return { ok: false, message: "Active partner account required." };
  try {
    const invoiceId = value(form, "invoiceId"), reference = value(form, "reference"), method = value(form, "method");
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(invoiceId) || !/^[A-Za-z0-9/-]{6,100}$/.test(reference) || !["UPI", "BANK_TRANSFER"].includes(method) || form.get("confirmed") !== "yes")
      throw new Error("Enter the payment method and reference and confirm the full invoice was paid.");
    await bizFlowFetch("payment-claim", partnerId, { invoiceId, reference, method });
    revalidatePath(`/partner/${partnerId}/logistics-service/invoices/${invoiceId}`);
    revalidatePath(`/partner/${partnerId}/settings/an-logistics/invoices/${invoiceId}`);
    return { ok: true, message: "Payment reference submitted for bank verification." };
  } catch (e) { return { ok: false, message: e instanceof Error ? e.message : "Payment reference could not be submitted." }; }
}

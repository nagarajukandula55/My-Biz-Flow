import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { getCurrentCustomer } from "@/lib/fieldForce/customerAuth";
import { settleBooking } from "@/lib/fieldForce/commission";
import { anyPayInclusiveLines } from "@/lib/anyPayAmounts";

const OWNER = "__platform_anypay__";
const MODULE = "booking-checkouts";
type Intent = { amount: number; externalOrderId: string; invoiceId?: string };
type Seller = { salesUrl: string; apiKey: string; gstRatePercent: number; hsnCode: string };
function sellerFor(partnerId: string): Seller {
  const config = JSON.parse(process.env.ANYPAY_BOOKING_SELLERS || "{}") as Record<string, Seller>;
  const seller = Object.prototype.hasOwnProperty.call(config, partnerId) ? config[partnerId] : undefined;
  if (!seller || !seller.apiKey || !seller.hsnCode || !Number.isFinite(seller.gstRatePercent) ||
      seller.gstRatePercent < 0 || seller.gstRatePercent > 100) throw new Error("This seller's ANy Pay collection is not configured.");
  const url = new URL(seller.salesUrl);
  if (url.protocol !== "https:" || !url.pathname.endsWith("/api/external/sales")) throw new Error("Invalid seller configuration.");
  return seller;
}
async function access(partnerId: string, bookingId: string) {
  const booking = await prisma.booking.findFirst({ where: { id: bookingId, partnerId }, include: { customer: true, address: true, service: true } });
  if (!booking) throw new Error("Booking not found.");
  if (await getSessionPartnerId() !== partnerId && (await getCurrentCustomer(partnerId))?.id !== booking.customerId)
    throw new Error("Not authorized.");
  return booking;
}
export async function bookingAnyPay(partnerId: string, bookingId: string, checkOnly: boolean) {
  const booking = await access(partnerId, bookingId);
  const seller = sellerFor(partnerId);
  const key = { partnerId: OWNER, moduleSlug: MODULE, recordKey: bookingId };
  const headers = { Authorization: "Bearer " + seller.apiKey, "Content-Type": "application/json" };
  if (checkOnly) {
    const row = await prisma.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: key } });
    if (!row) return { status: "NotStarted" };
    const intent = row.data as unknown as Intent;
    const url = new URL("/api/external/any-pay/status", seller.salesUrl);
    url.searchParams.set("externalOrderId", intent.externalOrderId);
    const res = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("Could not check payment status.");
    const status = await res.json();
    if (status.status !== "PAID") return { status: "Pending" };
    if (Math.round(Number(status.amount) * 100) !== intent.amount || (intent.invoiceId && status.invoiceId !== intent.invoiceId))
      throw new Error("Payment requires reconciliation.");
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM bookings WHERE id = ${bookingId} FOR UPDATE`;
      const current = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      if (current.customerPayable !== intent.amount || current.status === "cancelled") throw new Error("Booking changed. Contact accounts to reconcile.");
      await tx.booking.update({ where: { id: bookingId }, data: { paymentStatus: "paid" } });
    });
    return { status: "Paid" };
  }
  if (booking.paymentStatus === "paid" || booking.status === "cancelled" || booking.status === "requested")
    throw new Error("This booking is not payable.");
  const settlement = await settleBooking(bookingId);
  const intent = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM bookings WHERE id = ${bookingId} FOR UPDATE`;
    const current = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    if (current.paymentStatus === "paid" || current.status === "cancelled" || current.customerPayable !== settlement.customerPayable)
      throw new Error("Booking changed. Refresh before paying.");
    const row = await tx.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: key } });
    if (row) {
      const prior = row.data as unknown as Intent;
      if (prior.amount !== settlement.customerPayable) throw new Error("An earlier payment requires reconciliation.");
      return prior;
    }
    const next: Intent = { amount: settlement.customerPayable, externalOrderId: "my-biz-flow:booking:" + bookingId };
    await tx.businessRecord.create({ data: { ...key, data: next as unknown as Prisma.InputJsonValue } });
    return next;
  });
  const amount = intent.amount / 100;
  const res = await fetch(seller.salesUrl, { method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ externalOrderId: intent.externalOrderId, externalSource: "my-biz-flow", checkoutRequested: true,
      customer: { name: booking.customer.name, email: booking.customer.email || undefined, phone: booking.customer.phone, state: booking.address.state },
      lines: anyPayInclusiveLines(booking.service.name + " - " + booking.bookingNumber, amount, seller.gstRatePercent, seller.hsnCode) }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.invoiceId || !data.checkoutUrl) throw new Error("ANy Pay checkout is unavailable. Retry safely.");
  const url = new URL(data.checkoutUrl);
  if (url.origin !== new URL(seller.salesUrl).origin || !url.pathname.startsWith("/pay/")) throw new Error("Invalid checkout URL.");
  await prisma.businessRecord.update({ where: { partnerId_moduleSlug_recordKey: key },
    data: { data: { ...intent, invoiceId: data.invoiceId } as unknown as Prisma.InputJsonValue } });
  return { status: "Ready", checkoutUrl: url.toString() };
}

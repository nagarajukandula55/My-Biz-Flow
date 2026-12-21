import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { listPartnersWithReportsEnabled, sendPartnerTelegramAlert } from "@/lib/telegram";

const OWNER = "__platform_wallet_telegram__";
const CURSORS = "wallet-telegram-cursors";
const DELIVERIES = "wallet-telegram-deliveries";
type Cursor = { date: string; id: string };
export type WalletTelegramEvent = { id: string; type: string; direction: string; amount: string; status: string; createdAt: string };
type Event = WalletTelegramEvent;
const key = (moduleSlug: string, recordKey: string) => ({ partnerId_moduleSlug_recordKey: { partnerId: OWNER, moduleSlug, recordKey } });
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function walletTelegramMessage(event: Event) {
  const amount = Number(event.amount) / 100;
  const date = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(event.createdAt));
  const title = event.type === "WALLET_OPENED" ? "Wallet opened" : event.type === "WALLET_ACTIVATED" ? "Wallet activated" : event.type === "REFERRAL_COMMISSION" ? "Referral money credited" : "Wallet activity";
  const lifecycle = event.type === "WALLET_OPENED" || event.type === "WALLET_ACTIVATED";
  return [`<b>ANy Pay · ${title}</b>`, lifecycle ? "" : `${event.direction === "INFO" ? "Amount" : escape(event.direction)} · ₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    `Type: ${escape(event.type.replaceAll("_", " "))}`, `Status: ${escape(event.status)}`, `Time: ${escape(date)} IST`,
    `Reference: <code>${escape(event.id)}</code>`, event.type === "TOP_UP_REPORTED" || event.type === "TOP_UP_REQUESTED" ? "Bank verification is required before wallet credit." : ""].filter(Boolean).join("\n");
}

async function cursorFor(partnerId: string): Promise<Cursor> {
  const initial = { date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), id: "" };
  const row = await prisma.businessRecord.upsert({ where: key(CURSORS, partnerId), update: {},
    create: { partnerId: OWNER, moduleSlug: CURSORS, recordKey: partnerId, data: initial } });
  return row.data as unknown as Cursor;
}

async function advanceCursor(partnerId: string, cursor: Cursor) {
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM business_records WHERE "partnerId" = ${OWNER} AND "moduleSlug" = ${CURSORS} AND "recordKey" = ${partnerId} FOR UPDATE`;
    const row = await tx.businessRecord.findUniqueOrThrow({ where: key(CURSORS, partnerId) });
    const old = row.data as unknown as Cursor;
    if (cursor.date > old.date || (cursor.date === old.date && cursor.id > old.id))
      await tx.businessRecord.update({ where: { id: row.id }, data: { data: cursor } });
  });
}

export async function deliverWalletTelegramEvent(partnerId: string, event: Event) {
  const recordKey = partnerId + ":" + event.id;
  let row;
  try {
    row = await prisma.businessRecord.create({ data: { partnerId: OWNER, moduleSlug: DELIVERIES, recordKey,
      data: { partnerId, eventId: event.id, status: "Processing" } } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return "existing";
    throw error;
  }
  // Ambiguous or interrupted sends require review, avoiding duplicate messages.
  let sent = false;
  try { sent = await sendPartnerTelegramAlert(partnerId, "paymentReceived", walletTelegramMessage(event)); } catch { /* review */ }
  await prisma.businessRecord.update({ where: { id: row.id }, data: { data: {
    partnerId, eventId: event.id, status: sent ? "Sent" : "Review", attemptedAt: new Date().toISOString(),
  } as Prisma.InputJsonValue } });
  return sent ? "sent" : "review";
}

export async function deliverWalletTelegramEvents() {
  const sales = new URL(env.centralApiUrl());
  if (sales.protocol !== "https:" || !sales.pathname.endsWith("/api/external/sales")) throw new Error("Accounting URL is not configured.");
  const apiKey = env.centralApiKey();
  const partners = await listPartnersWithReportsEnabled();
  const totals = { sent: 0, review: 0, errors: 0 };
  for (const partner of partners) {
    try {
      let cursor = await cursorFor(partner.partnerId);
      for (let batch = 0; batch < 5; batch++) {
        const url = new URL("/api/external/wallet/events", sales.origin);
        url.search = new URLSearchParams({ ownerId: partner.partnerId, after: cursor.date, afterId: cursor.id }).toString();
        const response = await fetch(url, { headers: { Authorization: "Bearer " + apiKey }, cache: "no-store", signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error("Accounting event feed unavailable.");
        const data = await response.json() as { events?: Event[] };
        if (!Array.isArray(data.events)) throw new Error("Invalid event feed.");
        for (const event of data.events) {
          const result = await deliverWalletTelegramEvent(partner.partnerId, event);
          if (result === "sent") totals.sent++;
          if (result === "review") totals.review++;
          cursor = { date: new Date(event.createdAt).toISOString(), id: event.id };
          await advanceCursor(partner.partnerId, cursor);
        }
        if (data.events.length < 100) break;
      }
    } catch { totals.errors++; }
  }
  return totals;
}

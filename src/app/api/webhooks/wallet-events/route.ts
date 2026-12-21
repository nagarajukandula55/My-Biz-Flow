import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWalletEvent } from "@/lib/wallet-event-auth";
import { deliverWalletTelegramEvent } from "@/lib/wallet-telegram-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validEnvelope(value: unknown): value is {
  businessId: string; partnerId: string;
  event: { id: string; type: string; direction: string; amount: string; status: string; createdAt: string };
} {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  const bounded = (s: unknown): s is string => typeof s === "string" && s.length > 0 && s.length <= 100;
  if (!bounded(v.businessId) || !bounded(v.partnerId) || !v.event || typeof v.event !== "object") return false;
  const e = v.event as Record<string, unknown>;
  return typeof e.id === "string" && /^[wqproa]:[A-Za-z0-9_-]{1,100}$/.test(e.id) &&
    typeof e.type === "string" && /^[A-Z0-9_]{1,80}$/.test(e.type) &&
    typeof e.direction === "string" && ["INFO", "CREDIT", "DEBIT"].includes(e.direction) &&
    typeof e.amount === "string" && /^\d{1,14}(\.\d{1,2})?$/.test(e.amount) &&
    typeof e.status === "string" && /^[A-Z0-9_]{1,50}$/.test(e.status) &&
    typeof e.createdAt === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(e.createdAt) &&
    !Number.isNaN(Date.parse(e.createdAt));
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 16384) return NextResponse.json({ error: "Too large" }, { status: 413 });
  const body = await request.text();
  if (Buffer.byteLength(body) > 16384) return NextResponse.json({ error: "Too large" }, { status: 413 });
  if (!verifyWalletEvent(body, request.headers.get("x-wallet-timestamp") ?? "", request.headers.get("x-wallet-signature") ?? "",
    process.env.WALLET_EVENT_WEBHOOK_SECRET)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let parsed: unknown;
  try { parsed = JSON.parse(body); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!validEnvelope(parsed)) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  if (!process.env.WALLET_EVENT_BUSINESS_ID || parsed.businessId !== process.env.WALLET_EVENT_BUSINESS_ID)
    return NextResponse.json({ error: "Business not allowed" }, { status: 403 });
  const settings = await prisma.telegramSettings.findUnique({ where: { partnerId: parsed.partnerId } });
  // Partners without a connected Telegram destination have opted out.
  if (!settings || (!settings.chatId && !settings.groupChatId)) return NextResponse.json({ status: "not_configured" });
  const result = await deliverWalletTelegramEvent(parsed.partnerId, parsed.event);
  return NextResponse.json({ status: result });
}

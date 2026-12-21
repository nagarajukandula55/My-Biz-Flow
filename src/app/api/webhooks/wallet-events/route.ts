import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyWalletEvent } from "@/lib/wallet-event-auth";
import { deliverWalletTelegramEvent } from "@/lib/wallet-telegram-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const eventSchema = z.object({
  id: z.string().regex(/^[wqpr]:[A-Za-z0-9_-]{1,100}$/),
  type: z.string().regex(/^[A-Z0-9_]{1,80}$/),
  direction: z.enum(["INFO", "CREDIT", "DEBIT"]),
  amount: z.string().regex(/^\d{1,14}(\.\d{1,2})?$/),
  status: z.string().regex(/^[A-Z0-9_]{1,50}$/),
  createdAt: z.string().datetime(),
});
const envelope = z.object({ businessId: z.string().min(1).max(100), partnerId: z.string().min(1).max(100), event: eventSchema });

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 16384) return NextResponse.json({ error: "Too large" }, { status: 413 });
  const body = await request.text();
  if (Buffer.byteLength(body) > 16384) return NextResponse.json({ error: "Too large" }, { status: 413 });
  if (!verifyWalletEvent(body, request.headers.get("x-wallet-timestamp") ?? "", request.headers.get("x-wallet-signature") ?? "",
    process.env.WALLET_EVENT_WEBHOOK_SECRET)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let parsed;
  try { parsed = envelope.safeParse(JSON.parse(body)); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  if (!process.env.WALLET_EVENT_BUSINESS_ID || parsed.data.businessId !== process.env.WALLET_EVENT_BUSINESS_ID)
    return NextResponse.json({ error: "Business not allowed" }, { status: 403 });
  const settings = await prisma.telegramSettings.findUnique({ where: { partnerId: parsed.data.partnerId } });
  // Partners without a connected Telegram destination have opted out.
  if (!settings || (!settings.chatId && !settings.groupChatId)) return NextResponse.json({ status: "not_configured" });
  const result = await deliverWalletTelegramEvent(parsed.data.partnerId, parsed.data.event);
  return NextResponse.json({ status: result });
}

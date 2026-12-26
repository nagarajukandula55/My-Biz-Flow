import { NextResponse } from "next/server";
import { verifyTelegramAuth } from "@/lib/telegramLoginVerification";
import { prisma } from "@/lib/prisma";
import { env, telegramLoginConfigured } from "@/lib/env";
import { getPartner } from "@/lib/partnerData";
import { completePartnerLogin } from "@/lib/completePartnerLogin";

/** Verifies Telegram login and resolves the separately linked owner identity. */
type TelegramWidgetPayload = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

export async function POST(request: Request) {
  if (!telegramLoginConfigured()) {
    return NextResponse.json({ error: "Telegram login is not configured" }, { status: 503 });
  }

  let payload: TelegramWidgetPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const botToken = env.telegramBotToken();
  if (!botToken) {
    return NextResponse.json({ error: "Telegram login is not configured" }, { status: 503 });
  }

  if (!payload || typeof payload.id !== "number" || !Number.isSafeInteger(payload.id) || payload.id <= 0 || !verifyTelegramAuth(payload as unknown as Record<string, unknown>, botToken)) {
    return NextResponse.json({ error: "Invalid Telegram authentication payload" }, { status: 401 });
  }

  const linked = await prisma.partner.findUnique({ where: { telegramLoginUserId: String(payload.id) }, select: { id: true } });
  if (!linked) {
    return NextResponse.json({ redirect: "/login?error=telegram_not_connected" });
  }

  const partner = await getPartner(linked.id);
  if (!partner || partner.status !== "Active") {
    return NextResponse.json({ redirect: "/login?error=telegram_not_connected" });
  }

  const result = await completePartnerLogin(partner);
  if (!result.ok) {
    return NextResponse.json({ redirect: "/login?error=server_misconfigured" });
  }
  return NextResponse.json({ redirect: result.redirectPath });
}

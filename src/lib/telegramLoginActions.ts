"use server";
import { prisma } from "@/lib/prisma";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { env } from "@/lib/env";
import { verifyTelegramAuth } from "@/lib/telegramLoginVerification";
import { revalidatePath } from "next/cache";

export async function setTelegramLoginIdentity(payload: Record<string, unknown> | null) {
  const partnerId = await getSessionPartnerId();
  if (!partnerId) return { ok: false, message: "Sign in as the partner owner first." };
  const partner = await prisma.partner.findUnique({ where: { id: partnerId }, select: { status: true } });
  if (partner?.status !== "Active") return { ok: false, message: "An active partner account is required." };
  const token = env.telegramBotToken();
  if (payload !== null && (typeof payload.id !== "number" || !Number.isSafeInteger(payload.id) || payload.id <= 0 ||
      !token || !verifyTelegramAuth(payload, token))) {
    return { ok: false, message: "Telegram verification failed. Please try again." };
  }
  try {
    await prisma.partner.update({ where: { id: partnerId }, data: { telegramLoginUserId: payload ? String(payload.id) : null } });
  } catch {
    return { ok: false, message: "This Telegram account may already be linked to another partner." };
  }
  revalidatePath("/partner/" + partnerId + "/settings/telegram-login");
  return { ok: true, message: payload ? "Telegram login linked." : "Telegram login removed." };
}

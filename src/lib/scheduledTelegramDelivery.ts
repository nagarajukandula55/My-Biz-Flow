import { prisma } from "@/lib/prisma";
import { getTelegramSettings, sendRawTelegramMessage, type TelegramReportCadence } from "@/lib/telegram";

/** Retry only chats that have not received this scheduled report. */
export async function sendScheduledTelegramReport(
  partnerId: string, cadence: TelegramReportCadence, message: string, retryKey: string,
): Promise<boolean> {
  const settings = await getTelegramSettings(partnerId);
  const destination = settings.routing.report ?? "both";
  const chats = Array.from(new Set([
    ...((destination === "personal" || destination === "both") && settings.chatId ? [settings.chatId] : []),
    ...((destination === "group" || destination === "both") && settings.groupChatId ? [settings.groupChatId] : []),
  ]));
  if (!chats.length) return false;

  const previous = await prisma.telegramLogEntry.findMany({
    where: { partnerId, type: retryKey, sent: true },
    select: { chatId: true },
  });
  const delivered = new Set(previous.flatMap(row => row.chatId ? [row.chatId] : []));
  for (const chatId of chats) {
    if (delivered.has(chatId)) continue;
    const messageId = await sendRawTelegramMessage(chatId, message);
    await prisma.telegramLogEntry.create({
      data: {
        id: `tglog_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        partnerId, type: retryKey, message, chatId, sent: messageId !== null,
        messageId, reason: messageId === null ? "Telegram delivery failed or bot not configured" : null,
      },
    });
    if (messageId !== null) delivered.add(chatId);
  }
  if (!chats.every(chatId => delivered.has(chatId))) return false;

  const stamps: Record<string, string> = {};
  for (const [key, value] of Object.entries(settings.lastReportSentAt)) {
    if (value) stamps[key] = value.toISOString();
  }
  stamps[cadence] = new Date().toISOString();
  await prisma.telegramSettings.update({ where: { partnerId }, data: { lastReportSentAt: stamps } });
  return true;
}

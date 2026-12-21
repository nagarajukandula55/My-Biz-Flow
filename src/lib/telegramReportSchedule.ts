import type { ReportFrequency } from "@/lib/telegramTemplates";

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function istClock(now: Date): Date {
  return new Date(now.getTime() + IST_OFFSET_MS);
}

/** Runs before 06:00 IST belong to the previous evening's report. */
export function reportBusinessDay(now: Date): Date {
  return istClock(now).getUTCHours() < 6 ? new Date(now.getTime() - DAY_MS) : now;
}

export function reportDateKey(now: Date): string {
  return istClock(reportBusinessDay(now)).toISOString().slice(0, 10);
}

export function shouldSendReportToday(frequency: ReportFrequency, now: Date): boolean {
  const date = new Date(reportDateKey(now) + "T12:00:00Z");
  if (frequency === "DAILY") return true;
  if (frequency === "WEEKLY") return date.getUTCDay() === 6;
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return date.getUTCDate() === lastDay;
}

/** Allow delayed scheduled runs through the following morning. */
export function isWithinReportWindow(now: Date): boolean {
  const clock = istClock(now);
  const minutes = clock.getUTCHours() * 60 + clock.getUTCMinutes();
  return minutes >= 20 * 60 + 30 || minutes < 6 * 60;
}

export function alreadySentToday(lastSent: Date | null | undefined, now: Date): boolean {
  return Boolean(lastSent && reportDateKey(lastSent) === reportDateKey(now));
}

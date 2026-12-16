import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
import { isAuthorizedCronRequest } from "@/lib/cronAuthorization";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getAnyPayPeriod } from "@/lib/anyPaySubscription";
import { listPartners } from "@/lib/partnerData";
import { sendPartnerTelegramAlert } from "@/lib/telegram";
import { subscriptionExpiringMessage } from "@/lib/telegramTemplates";
import { istStartOfDay } from "@/lib/format";
import { notifyAdmins } from "@/lib/platformSettings";

const WARNING_DAYS_BEFORE = 3;

// IST calendar-day boundaries, not the cron runner's local (UTC) day — the
// old `new Date(d.getFullYear(), d.getMonth(), d.getDate())` zeroed out the
// runner's own UTC day, which can be off by a day from the IST day a
// partner actually experiences, firing this alert on the wrong date.
function daysUntil(date: Date, now: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((istStartOfDay(date).getTime() - istStartOfDay(now).getTime()) / msPerDay);
}

/**
 * Runs daily (see .github/workflows/cron.yml) — there's no automatic
 * recurring subscription billing (payments are recorded manually by a
 * Super Admin, see the Admin app's Subscribers editor), so the only
 * expiry date this app actually tracks is a Trial partner's trialEndAt.
 * Fires a Telegram alert exactly WARNING_DAYS_BEFORE days out and again on
 * the expiry day itself — each fires on exactly one calendar day per
 * partner, so this needs no separate "already sent" dedup flag the way
 * the daily/weekly/monthly report cron does.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), env.cronSecret())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const partners = await listPartners();
  let sentCount = 0;

  for (const partner of partners) {
    if (partner.subscriptionStatus === "Active") {
      const period = await getAnyPayPeriod(partner.id);
      if (period && period.planId === partner.planId && Date.parse(period.periodEnd) <= now.getTime()) {
        await prisma.$transaction(async tx => {
          await tx.$queryRaw`SELECT id FROM partners WHERE id = ${partner.id} FOR UPDATE`;
          const current = await tx.partner.findUniqueOrThrow({ where: { id: partner.id } });
          const row = await tx.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: { partnerId: "__platform_anypay__", moduleSlug: "subscription-periods", recordKey: partner.id } } });
          const fresh = row?.data as unknown as { periodEnd: string; planId: string } | undefined;
          if (current.subscriptionStatus === "Active" && fresh && fresh.planId === current.planId && Date.parse(fresh.periodEnd) <= Date.now())
            await tx.partner.update({ where: { id: partner.id }, data: { subscriptionStatus: "PastDue" } });
        });
      }
    }
    if (partner.subscriptionStatus !== "Trial" || !partner.trialEndAt) continue;
    const remaining = daysUntil(partner.trialEndAt, now);
    if (remaining !== WARNING_DAYS_BEFORE && remaining !== 0) continue;

    await sendPartnerTelegramAlert(
      partner.id,
      "subscriptionExpiring",
      await subscriptionExpiringMessage({
        partnerBusinessName: partner.businessName,
        expiresOn: partner.trialEndAt.toISOString().slice(0, 10),
        planName: "Trial",
      })
    );

    // Ops-facing ping — sales follow-up signal (a trial approaching/at
    // expiry is exactly when a human should be deciding whether to call
    // the partner, not something that should only ever reach the partner
    // themselves). Best-effort, never blocks the partner-facing alert
    // above.
    try {
      await notifyAdmins(
        `⏰ <b>Trial ${remaining === 0 ? "Expires Today" : `Expires in ${remaining} day(s)`}</b>\n\n<pre>\nBusiness   ${partner.businessName}\nPartner ID ${partner.id}\nExpiry     ${partner.trialEndAt.toISOString().slice(0, 10)}\n</pre>`
      );
    } catch {
      // Best-effort — the partner-facing alert already went out either way.
    }

    sentCount += 1;
  }

  return NextResponse.json({ ok: true, partnersConsidered: partners.length, sent: sentCount });
}

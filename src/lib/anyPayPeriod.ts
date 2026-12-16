import { prisma } from "@/lib/prisma";

export async function getAnyPayPeriod(partnerId: string) {
  const row = await prisma.businessRecord.findUnique({ where: { partnerId_moduleSlug_recordKey: {
    partnerId: "__platform_anypay__", moduleSlug: "subscription-periods", recordKey: partnerId } } });
  return row?.data as unknown as { periodEnd: string; planId: string } | undefined;
}

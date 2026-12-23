import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { withRecordLock } from "@/lib/withRecordLock";

// Only call for an existing account. This keeps arbitrary identifiers from
// creating records and serializes attempts across serverless instances.
export async function guardedPasswordAttempt<T>(scope: string, accountId: string, verify: () => Promise<T | null>): Promise<T | null> {
  const key = createHash("sha256").update(`${scope}:${accountId}`).digest("hex");
  const where = { partnerId_moduleSlug_recordKey: { partnerId: "__platform_security__", moduleSlug: "password-attempts", recordKey: key } };
  return withRecordLock("password-attempts", key, async () => {
    const row = await prisma.businessRecord.findUnique({ where });
    const state = row?.data as { count?: number; until?: number } | undefined;
    const now = Date.now();
    const count = state && Number(state.until) > now ? Number(state.count) || 0 : 0;
    if (count >= 5) return null;
    const result = await verify();
    const data = result ? { count: 0, until: 0 } : { count: count + 1, until: count ? Number(state!.until) : now + 900000 };
    await prisma.businessRecord.upsert({ where, create: { ...where.partnerId_moduleSlug_recordKey, data }, update: { data } });
    return result;
  });
}

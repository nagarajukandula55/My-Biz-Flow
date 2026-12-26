import { prisma } from "@/lib/prisma";
import { phoneLookupVariants } from "@/lib/phone";
import { verifyPassword } from "@/lib/passwords";

// Select only the fields needed to authenticate. Optional profile columns must
// not prevent password login when a feature migration has not yet been applied.
export const loginAccountSelect = { id: true, partnerTypeId: true, mustChangePassword: true, status: true } as const;

export async function findLoginAccount(identifier: string) {
  const trimmed = identifier.trim();
  if (!trimmed) return null;
  return prisma.partner.findFirst({
    where: { OR: [{ id: trimmed }, { loginContact: { in: phoneLookupVariants(trimmed) } }] },
    select: loginAccountSelect,
  });
}

export async function verifyLoginPassword(id: string, password: string) {
  const account = await prisma.partner.findUnique({ where: { id }, select: { passwordHash: true } });
  return account ? verifyPassword(password, account.passwordHash) : false;
}

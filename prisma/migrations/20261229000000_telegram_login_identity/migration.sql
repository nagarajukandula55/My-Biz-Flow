-- Partner is mapped to the existing `partners` table in schema.prisma.
-- Additive and repeatable so the targeted production repair can run first.
-- No existing partner data is modified.
ALTER TABLE "partners" ADD COLUMN IF NOT EXISTS "telegramLoginUserId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "partners_telegramLoginUserId_key" ON "partners"("telegramLoginUserId");

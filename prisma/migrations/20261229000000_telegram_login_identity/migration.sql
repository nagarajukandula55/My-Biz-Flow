ALTER TABLE "Partner" ADD COLUMN "telegramLoginUserId" TEXT;
CREATE UNIQUE INDEX "Partner_telegramLoginUserId_key" ON "Partner"("telegramLoginUserId");

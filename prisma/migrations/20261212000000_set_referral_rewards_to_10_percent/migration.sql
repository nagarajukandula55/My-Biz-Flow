-- Referral rewards are 10% of the referred customer's first captured payment.
-- Preserve already paid/approved historical rewards; normalize active programs and
-- pending rewards so the new policy applies before qualification.
UPDATE "wholesale_referral_programs"
SET "rewardPercentBps" = 1000;

UPDATE "wholesale_referral_rewards"
SET "rewardPercentBps" = 1000
WHERE "status" IN ('Pending', 'Qualified');

ALTER TABLE "wholesale_referral_programs"
  ALTER COLUMN "rewardPercentBps" SET DEFAULT 1000;

ALTER TABLE "wholesale_referral_rewards"
  ALTER COLUMN "rewardPercentBps" SET DEFAULT 1000;

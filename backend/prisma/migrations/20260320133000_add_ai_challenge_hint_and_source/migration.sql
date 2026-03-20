ALTER TABLE "AiChallenge"
ADD COLUMN "hint" TEXT,
ADD COLUMN "source" TEXT NOT NULL DEFAULT 'ai';

UPDATE "AiChallenge"
SET "hint" = 'Break the challenge into one small step at a time and validate each step before moving on.'
WHERE "hint" IS NULL;

ALTER TABLE "AiChallenge"
ALTER COLUMN "hint" SET NOT NULL;

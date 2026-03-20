ALTER TABLE "DailyLog"
ADD COLUMN "roadmapDay" INTEGER;

UPDATE "DailyLog"
SET "roadmapDay" = 1
WHERE "roadmapDay" IS NULL;

ALTER TABLE "DailyLog"
ALTER COLUMN "roadmapDay" SET NOT NULL;

DROP INDEX "DailyLog_userId_logDate_key";

CREATE UNIQUE INDEX "DailyLog_userId_roadmapDay_key" ON "DailyLog"("userId", "roadmapDay");

-- Add sessionId to Signal and backfill existing rows
ALTER TABLE "Signal" ADD COLUMN "sessionId" TEXT;

UPDATE "Signal"
SET "sessionId" = "id"
WHERE "sessionId" IS NULL;

ALTER TABLE "Signal" ALTER COLUMN "sessionId" SET NOT NULL;

CREATE UNIQUE INDEX "Signal_sessionId_explanationId_variantId_key"
ON "Signal" ("sessionId", "explanationId", "variantId");

CREATE INDEX "Signal_sessionId_idx" ON "Signal" ("sessionId");

-- Add category to Report and make reason optional
ALTER TABLE "Report" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'unsafe';
ALTER TABLE "Report" ALTER COLUMN "reason" DROP NOT NULL;

-- Engagement lineage (replace/revoke) + status enum: AWAITING_APPROVAL -> SENT

CREATE TYPE "EngagementStatus_new" AS ENUM (
  'DRAFT',
  'SENT',
  'APPROVED',
  'SUPERSEDED',
  'REVOKED',
  'EXPIRED',
  'REJECTED'
);

ALTER TABLE "ItrEngagement" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "ItrEngagement"
  ALTER COLUMN "status" TYPE "EngagementStatus_new"
  USING (
    CASE "status"::text
      WHEN 'DRAFT' THEN 'DRAFT'::"EngagementStatus_new"
      WHEN 'AWAITING_APPROVAL' THEN 'SENT'::"EngagementStatus_new"
      WHEN 'APPROVED' THEN 'APPROVED'::"EngagementStatus_new"
      WHEN 'REJECTED' THEN 'REJECTED'::"EngagementStatus_new"
      ELSE 'DRAFT'::"EngagementStatus_new"
    END
  );

ALTER TABLE "ItrEngagement" ALTER COLUMN "status" SET DEFAULT 'DRAFT'::"EngagementStatus_new";

DROP TYPE "EngagementStatus";
ALTER TYPE "EngagementStatus_new" RENAME TO "EngagementStatus";

ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "versionNumber" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "supersedesId" TEXT;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "supersededById" TEXT;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "revokedAt" TIMESTAMP(3);
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "revokedReason" TEXT;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "revokedByUserId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "ItrEngagement_supersededById_key" ON "ItrEngagement"("supersededById");

CREATE INDEX IF NOT EXISTS "ItrEngagement_supersedesId_idx" ON "ItrEngagement"("supersedesId");

ALTER TABLE "ItrEngagement"
  ADD CONSTRAINT "ItrEngagement_supersedesId_fkey"
  FOREIGN KEY ("supersedesId") REFERENCES "ItrEngagement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ItrEngagement"
  ADD CONSTRAINT "ItrEngagement_supersededById_fkey"
  FOREIGN KEY ("supersededById") REFERENCES "ItrEngagement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ItrEngagement"
  ADD CONSTRAINT "ItrEngagement_revokedByUserId_fkey"
  FOREIGN KEY ("revokedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

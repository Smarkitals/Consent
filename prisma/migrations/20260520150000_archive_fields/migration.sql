-- Soft archive fields (no data loss). Hard deletes remain disabled in application code.

ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "archivedByUserId" TEXT;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "archiveReason" TEXT;
ALTER TABLE "Client" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "archivedByUserId" TEXT;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "archiveReason" TEXT;
ALTER TABLE "ItrEngagement" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Client_archivedAt_idx" ON "Client"("archivedAt");
CREATE INDEX IF NOT EXISTS "ItrEngagement_archivedAt_idx" ON "ItrEngagement"("archivedAt");

ALTER TABLE "Client"
  ADD CONSTRAINT "Client_archivedByUserId_fkey"
  FOREIGN KEY ("archivedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ItrEngagement"
  ADD CONSTRAINT "ItrEngagement_archivedByUserId_fkey"
  FOREIGN KEY ("archivedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

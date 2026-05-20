-- Production audit trail: structured fields + append-only (enforced in application code).

ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "eventType" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "clientId" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "engagementId" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "performedByEmail" TEXT;
ALTER TABLE "AuditLog" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

UPDATE "AuditLog" SET "eventType" = "action" WHERE "eventType" IS NULL;
UPDATE "AuditLog" SET "metadata" = "details" WHERE "metadata" IS NULL AND "details" IS NOT NULL;

UPDATE "AuditLog" al
SET "clientId" = al."entityId"
WHERE al."entityType" = 'Client' AND al."clientId" IS NULL;

UPDATE "AuditLog" al
SET "engagementId" = al."entityId"
WHERE al."entityType" = 'ItrEngagement' AND al."engagementId" IS NULL;

UPDATE "AuditLog" al
SET "clientId" = e."clientId"
FROM "ItrEngagement" e
WHERE al."entityType" = 'ItrEngagement'
  AND al."entityId" = e."id"
  AND al."clientId" IS NULL;

CREATE INDEX IF NOT EXISTS "AuditLog_eventType_idx" ON "AuditLog"("eventType");
CREATE INDEX IF NOT EXISTS "AuditLog_clientId_idx" ON "AuditLog"("clientId");
CREATE INDEX IF NOT EXISTS "AuditLog_engagementId_idx" ON "AuditLog"("engagementId");
CREATE INDEX IF NOT EXISTS "AuditLog_userId_idx" ON "AuditLog"("userId");

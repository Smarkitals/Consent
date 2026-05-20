-- Production indexes for admin search, dashboard counts, and audit filters.
-- Safe to re-run: uses IF NOT EXISTS.

-- Client (mobile stored as phone)
CREATE INDEX IF NOT EXISTS "Client_pan_idx" ON "Client"("pan");
CREATE INDEX IF NOT EXISTS "Client_phone_idx" ON "Client"("phone");

-- ItrEngagement (engagementType → engagementKind + storedTemplateType)
CREATE INDEX IF NOT EXISTS "ItrEngagement_engagementCode_idx" ON "ItrEngagement"("engagementCode");
CREATE INDEX IF NOT EXISTS "ItrEngagement_engagementKind_idx" ON "ItrEngagement"("engagementKind");
CREATE INDEX IF NOT EXISTS "ItrEngagement_storedTemplateType_idx" ON "ItrEngagement"("storedTemplateType");
CREATE INDEX IF NOT EXISTS "ItrEngagement_archivedAt_status_idx" ON "ItrEngagement"("archivedAt", "status");
CREATE INDEX IF NOT EXISTS "ItrEngagement_archivedAt_updatedAt_idx" ON "ItrEngagement"("archivedAt", "updatedAt" DESC);

-- ApprovalToken (token → tokenHash)
CREATE INDEX IF NOT EXISTS "ApprovalToken_tokenHash_idx" ON "ApprovalToken"("tokenHash");
CREATE INDEX IF NOT EXISTS "ApprovalToken_engagementId_expiresAt_idx" ON "ApprovalToken"("engagementId", "expiresAt");

-- EmailOtpLog
CREATE INDEX IF NOT EXISTS "EmailOtpLog_status_idx" ON "EmailOtpLog"("status");

-- AuditLog (timeline + filtered exports)
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "AuditLog_clientId_createdAt_idx" ON "AuditLog"("clientId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "AuditLog_engagementId_createdAt_idx" ON "AuditLog"("engagementId", "createdAt" DESC);

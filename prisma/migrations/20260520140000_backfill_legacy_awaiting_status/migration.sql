-- Idempotent backfill: any row still stored as AWAITING_APPROVAL becomes SENT.
-- Safe after 20260520120000_engagement_versioning (enum no longer includes AWAITING_APPROVAL).

UPDATE "ItrEngagement"
SET "status" = 'SENT'::"EngagementStatus"
WHERE "status"::text = 'AWAITING_APPROVAL';

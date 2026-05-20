-- Add VIEWER role for read-only staff access.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'VIEWER';

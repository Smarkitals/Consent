import { EngagementStatus } from "@prisma/client";

export { EngagementStatus };

/** Removed from Prisma enum — still may appear in unmigrated DB rows or cached payloads. */
export const LEGACY_AWAITING_APPROVAL = "AWAITING_APPROVAL" as const;

const PRISMA_STATUSES = new Set<string>(Object.values(EngagementStatus));

export const ENGAGEMENT_STATUS_LABELS: Record<EngagementStatus, string> = {
  [EngagementStatus.DRAFT]: "Draft",
  [EngagementStatus.SENT]: "Sent for consent",
  [EngagementStatus.APPROVED]: "Approved",
  [EngagementStatus.SUPERSEDED]: "Superseded",
  [EngagementStatus.REVOKED]: "Revoked",
  [EngagementStatus.EXPIRED]: "Expired",
  [EngagementStatus.REJECTED]: "Rejected",
};

/** Map legacy / unknown values to a valid Prisma enum member. */
export function normalizeEngagementStatus(status: string): EngagementStatus {
  if (status === LEGACY_AWAITING_APPROVAL) return EngagementStatus.SENT;
  if (PRISMA_STATUSES.has(status)) return status as EngagementStatus;
  return EngagementStatus.DRAFT;
}

export function getEngagementStatusLabel(status: string): string {
  return ENGAGEMENT_STATUS_LABELS[normalizeEngagementStatus(status)];
}

/** Client is in “sent for consent” workflow (legacy AWAITING_APPROVAL included). */
export function isSentForConsent(status: string): boolean {
  return normalizeEngagementStatus(status) === EngagementStatus.SENT;
}

export function isTerminalEngagementStatus(status: string): boolean {
  const n = normalizeEngagementStatus(status);
  return (
    n === EngagementStatus.APPROVED ||
    n === EngagementStatus.SUPERSEDED ||
    n === EngagementStatus.REVOKED ||
    n === EngagementStatus.EXPIRED
  );
}

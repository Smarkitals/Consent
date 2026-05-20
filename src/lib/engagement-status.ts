import { EngagementStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";

export { EngagementStatus };

const SENT_FOR_CONSENT_LABEL = "Sent for Consent";

/** Legacy value — same workflow as SENT (present in DB + Prisma after schema sync). */
export const LEGACY_AWAITING_APPROVAL = "AWAITING_APPROVAL" as EngagementStatus;

/** Statuses that mean “sent / awaiting client consent”. */
export const PENDING_CONSENT_STATUSES: readonly EngagementStatus[] = [
  EngagementStatus.SENT,
  LEGACY_AWAITING_APPROVAL,
];

const PRISMA_STATUSES = new Set<string>(Object.values(EngagementStatus));

const STATUS_LABELS: Record<string, string> = {
  [EngagementStatus.DRAFT]: "Draft",
  [EngagementStatus.SENT]: SENT_FOR_CONSENT_LABEL,
  [LEGACY_AWAITING_APPROVAL]: SENT_FOR_CONSENT_LABEL,
  [EngagementStatus.APPROVED]: "Approved",
  [EngagementStatus.SUPERSEDED]: "Superseded",
  [EngagementStatus.REVOKED]: "Revoked",
  [EngagementStatus.EXPIRED]: "Expired",
  [EngagementStatus.REJECTED]: "Rejected",
};

/**
 * Canonical status for comparisons. Legacy AWAITING_APPROVAL maps to SENT.
 * New writes should always use SENT.
 */
export function normalizeEngagementStatus(status: string): EngagementStatus {
  if (status === LEGACY_AWAITING_APPROVAL) return EngagementStatus.SENT;
  if (PRISMA_STATUSES.has(status)) return status as EngagementStatus;
  return EngagementStatus.DRAFT;
}

/** True when the engagement is in the sent-for-consent workflow. */
export function isPendingStatus(status: string): boolean {
  return status === EngagementStatus.SENT || status === LEGACY_AWAITING_APPROVAL;
}

export function getEngagementStatusLabel(status: string): string {
  if (isPendingStatus(status)) return SENT_FOR_CONSENT_LABEL;
  return STATUS_LABELS[status] ?? STATUS_LABELS[normalizeEngagementStatus(status)] ?? status;
}

/** Prisma filter: count/list engagements awaiting client consent. */
export function pendingConsentStatusWhere(): Prisma.ItrEngagementWhereInput {
  return {
    archivedAt: null,
    status: { in: [...PENDING_CONSENT_STATUSES] },
  };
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

/** @deprecated Use isPendingStatus */
export const isSentForConsent = isPendingStatus;

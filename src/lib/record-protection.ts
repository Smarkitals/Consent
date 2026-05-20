import { ApprovalStatus } from "@prisma/client";
import type { Client, ItrEngagement } from "@prisma/client";
import { engagementStaffContentLocked } from "@/lib/engagement-lineage";

/** Models that must never be hard-deleted (use archive / retain only). */
export const HARD_DELETE_BLOCKED_MODELS = new Set([
  "Client",
  "ItrEngagement",
  "AuditLog",
  "EmailOtpLog",
  "OtpLog",
  "ApprovalToken",
  "MandatoryDeclarationAcceptance",
  "ItrFilingSummary",
]);

export type ArchiveView = "active" | "archived";

export function parseArchiveView(raw?: string | null): ArchiveView {
  return raw === "archived" ? "archived" : "active";
}

export function isRecordArchived(record: { archivedAt: Date | null }): boolean {
  return record.archivedAt != null;
}

/** Approved / signed engagements are immutable in production. */
export function isEngagementImmutable(
  e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus" | "approvedAt">
): boolean {
  return Boolean(e.approvalLocked) || e.approvalStatus === ApprovalStatus.APPROVED || e.approvedAt != null;
}

export function isEngagementEditable(
  e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus" | "status" | "archivedAt">
): boolean {
  if (isRecordArchived(e)) return false;
  return !engagementStaffContentLocked(e);
}

export function canArchiveEngagement(
  e: Pick<
    ItrEngagement,
    "approvalLocked" | "approvalStatus" | "approvedAt" | "archivedAt" | "status"
  >
): { allowed: boolean; reason?: string } {
  if (isRecordArchived(e)) {
    return { allowed: false, reason: "This engagement is already archived." };
  }
  if (isEngagementImmutable(e)) {
    return {
      allowed: false,
      reason:
        "Approved engagements cannot be archived or removed. The signed record and audit trail are kept permanently.",
    };
  }
  return { allowed: true };
}

export function canArchiveClient(
  client: Pick<Client, "archivedAt">,
  engagements: Pick<ItrEngagement, "approvalLocked" | "approvalStatus" | "approvedAt" | "archivedAt">[]
): { allowed: boolean; reason?: string } {
  if (isRecordArchived(client)) {
    return { allowed: false, reason: "This client is already archived." };
  }
  const blocking = engagements.filter((e) => !isRecordArchived(e) && isEngagementImmutable(e));
  if (blocking.length > 0) {
    return {
      allowed: false,
      reason:
        "Cannot archive client while an active approved engagement exists. Archive only applies to draft or non-approved workflows.",
    };
  }
  return { allowed: true };
}

export function activeClientWhere(): { archivedAt: null } {
  return { archivedAt: null };
}

export function archivedClientWhere(): { archivedAt: { not: null } } {
  return { archivedAt: { not: null } };
}

export function activeEngagementWhere(): { archivedAt: null } {
  return { archivedAt: null };
}

export function archivedEngagementWhere(): { archivedAt: { not: null } } {
  return { archivedAt: { not: null } };
}

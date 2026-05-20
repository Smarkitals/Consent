import { ApprovalStatus, EngagementStatus } from "@prisma/client";
import type { ItrEngagement } from "@prisma/client";
import { isRecordArchived } from "@/lib/record-protection";

type EngagementCorrectionFields = Pick<
  ItrEngagement,
  | "status"
  | "approvalLocked"
  | "approvalStatus"
  | "approvedAt"
  | "supersededById"
  | "archivedAt"
>;

/** Approved / signed records must be corrected via Replace, not inline edits or revoke. */
export function canReplaceEngagement(
  e: EngagementCorrectionFields
): { allowed: boolean; reason?: string } {
  if (isRecordArchived(e)) {
    return { allowed: false, reason: "Archived engagements cannot be replaced." };
  }
  if (e.status !== EngagementStatus.APPROVED) {
    return {
      allowed: false,
      reason: "Only approved engagements can be replaced. Use revoke for in-flight consent workflows.",
    };
  }
  if (e.supersededById) {
    return { allowed: false, reason: "This engagement has already been superseded." };
  }
  if (!e.approvalLocked || e.approvalStatus !== ApprovalStatus.APPROVED || !e.approvedAt) {
    return { allowed: false, reason: "Engagement is not in a completed approval state." };
  }
  return { allowed: true };
}

/** Revoke in-flight or erroneous workflows; approved records use Replace instead. */
export function canRevokeEngagement(
  e: EngagementCorrectionFields
): { allowed: boolean; reason?: string } {
  if (isRecordArchived(e)) {
    return { allowed: false, reason: "Archived engagements cannot be revoked." };
  }
  if (e.status === EngagementStatus.REVOKED) {
    return { allowed: false, reason: "This engagement is already revoked." };
  }
  if (e.status === EngagementStatus.SUPERSEDED) {
    return { allowed: false, reason: "Superseded engagements cannot be revoked." };
  }
  if (e.status === EngagementStatus.APPROVED) {
    return {
      allowed: false,
      reason:
        "Approved engagements cannot be revoked. Use Replace engagement to create a corrected draft version.",
    };
  }
  return { allowed: true };
}

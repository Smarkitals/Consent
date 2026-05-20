import { prisma } from "./prisma";
import type { ItrEngagement } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { isEngagementEditable, isEngagementImmutable, isRecordArchived } from "./record-protection";

export function isEngagementLocked(
  e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus" | "approvedAt">
): boolean {
  return isEngagementImmutable(e);
}

export async function requireEngagementUnlocked(engagementId: string) {
  const e = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: {
      id: true,
      approvalLocked: true,
      approvalStatus: true,
      approvedAt: true,
      status: true,
      archivedAt: true,
    },
  });
  if (!e) return { ok: false as const, error: "Engagement not found" };
  if (isRecordArchived(e)) {
    return {
      ok: false as const,
      error: "This engagement is archived and cannot be edited.",
    };
  }
  if (!isEngagementEditable(e)) {
    return {
      ok: false as const,
      error:
        e.status === EngagementStatus.SUPERSEDED ||
        e.status === EngagementStatus.REVOKED ||
        e.status === EngagementStatus.EXPIRED
          ? "This engagement can no longer be edited."
          : "This engagement is approved and locked. Signed records cannot be changed.",
    };
  }
  return { ok: true as const, engagement: e };
}

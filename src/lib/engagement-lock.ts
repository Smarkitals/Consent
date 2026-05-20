import { prisma } from "./prisma";
import type { ItrEngagement } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { engagementStaffContentLocked } from "./engagement-lineage";

export function isEngagementLocked(e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus">): boolean {
  return e.approvalLocked || e.approvalStatus === "APPROVED";
}

export async function requireEngagementUnlocked(engagementId: string) {
  const e = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: { id: true, approvalLocked: true, approvalStatus: true, status: true },
  });
  if (!e) return { ok: false as const, error: "Engagement not found" };
  if (engagementStaffContentLocked(e)) {
    return {
      ok: false as const,
      error:
        e.status === EngagementStatus.SUPERSEDED ||
        e.status === EngagementStatus.REVOKED ||
        e.status === EngagementStatus.EXPIRED
          ? "This engagement can no longer be edited."
          : "This engagement is approved and locked.",
    };
  }
  return { ok: true as const, engagement: e };
}

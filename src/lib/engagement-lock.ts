import { prisma } from "./prisma";
import type { ItrEngagement } from "@prisma/client";

export function isEngagementLocked(e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus">): boolean {
  return e.approvalLocked || e.approvalStatus === "APPROVED";
}

export async function requireEngagementUnlocked(engagementId: string) {
  const e = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: { id: true, approvalLocked: true, approvalStatus: true },
  });
  if (!e) return { ok: false as const, error: "Engagement not found" };
  if (isEngagementLocked(e)) return { ok: false as const, error: "This engagement is approved and locked." };
  return { ok: true as const, engagement: e };
}

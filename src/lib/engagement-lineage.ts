import type { ItrEngagement } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";

/** Ordered chain from earliest predecessor → latest successor for the same client lineage. */
export async function getEngagementVersionChainOrdered(engagementId: string) {
  const start = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: { id: true, clientId: true, supersedesId: true },
  });
  if (!start) return [];

  let rootId = start.id;
  for (;;) {
    const row = await prisma.itrEngagement.findUnique({
      where: { id: rootId },
      select: { supersedesId: true },
    });
    if (!row?.supersedesId) break;
    rootId = row.supersedesId;
  }

  const ordered: string[] = [];
  let cur: string | null = rootId;
  for (;;) {
    if (!cur) break;
    ordered.push(cur);
    const successorRow: { id: string } | null = await prisma.itrEngagement.findFirst({
      where: { supersedesId: cur, clientId: start.clientId },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    cur = successorRow?.id ?? null;
  }
  return ordered;
}

export async function getEngagementChainRowsForDisplay(engagementId: string) {
  const ids = await getEngagementVersionChainOrdered(engagementId);
  if (ids.length === 0) return [];
  const rows = await prisma.itrEngagement.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      engagementCode: true,
      status: true,
      versionNumber: true,
      createdAt: true,
      approvedAt: true,
      supersededById: true,
      supersedesId: true,
    },
  });
  const map = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => map.get(id)).filter(Boolean) as typeof rows;
}

const NO_STAFF_EDIT: EngagementStatus[] = [
  EngagementStatus.APPROVED,
  EngagementStatus.SUPERSEDED,
  EngagementStatus.REVOKED,
  EngagementStatus.EXPIRED,
];

export function engagementStaffContentLocked(
  e: Pick<ItrEngagement, "approvalLocked" | "approvalStatus" | "status">
): boolean {
  if (e.approvalLocked || e.approvalStatus === "APPROVED") return true;
  return NO_STAFF_EDIT.includes(e.status);
}

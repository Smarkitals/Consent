import type { Prisma } from "@prisma/client";

export async function bumpEngagementDocumentVersion(
  tx: Prisma.TransactionClient,
  engagementId: string
): Promise<number> {
  const updated = await tx.itrEngagement.update({
    where: { id: engagementId },
    data: { documentVersion: { increment: 1 } },
    select: { documentVersion: true },
  });
  return updated.documentVersion;
}

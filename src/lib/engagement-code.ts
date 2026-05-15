import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { clientNumberFromCode } from "@/lib/client-code";

export function formatEngagementCode(clientCode: string, sequence: number): string {
  const num = clientNumberFromCode(clientCode);
  return `ENGLLP-${num}-${String(sequence).padStart(3, "0")}`;
}

function parseEngagementSequence(engagementCode: string, clientCode: string): number | null {
  const num = clientNumberFromCode(clientCode);
  const prefix = `ENGLLP-${num}-`;
  if (!engagementCode.startsWith(prefix)) return null;
  const tail = engagementCode.slice(prefix.length);
  const seq = parseInt(tail, 10);
  return Number.isNaN(seq) ? null : seq;
}

/** Next ENGLLP-####-### for this client (transaction-safe). */
export async function allocateNextEngagementCode(
  tx: Prisma.TransactionClient,
  clientId: string,
  clientCode: string
): Promise<string> {
  const existing = await tx.itrEngagement.findMany({
    where: { clientId },
    select: { engagementCode: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    if (!row.engagementCode) continue;
    const seq = parseEngagementSequence(row.engagementCode, clientCode);
    if (seq !== null && seq > maxSeq) maxSeq = seq;
  }

  return formatEngagementCode(clientCode, maxSeq + 1);
}

/** Backfill engagements missing valid codes (idempotent). */
export async function ensureAllEngagementsHaveCodes() {
  const engagements = await prisma.itrEngagement.findMany({
    select: { id: true, engagementCode: true, clientId: true, client: { select: { clientCode: true } } },
    orderBy: { createdAt: "asc" },
  });

  const missing = engagements.filter(
    (e) =>
      !e.engagementCode ||
      !e.client.clientCode ||
      !parseEngagementSequence(e.engagementCode, e.client.clientCode)
  );
  if (missing.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const row of missing) {
      const clientCode = row.client.clientCode;
      if (!clientCode) continue;
      const code = await allocateNextEngagementCode(tx, row.clientId, clientCode);
      await tx.itrEngagement.update({ where: { id: row.id }, data: { engagementCode: code } });
    }
  });
}

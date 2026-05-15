import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const PREFIX = "SSLLP";

export function formatClientCode(sequence: number): string {
  return `${PREFIX}-${String(sequence).padStart(4, "0")}`;
}

function parseClientSequence(clientCode: string): number | null {
  const m = clientCode.trim().match(/^SSLLP-(\d+)$/i);
  if (!m) return null;
  return parseInt(m[1], 10);
}

/** Next SSLLP-#### code (transaction-safe). */
export async function allocateNextClientCode(tx: Prisma.TransactionClient): Promise<string> {
  const rows = await tx.client.findMany({
    where: { clientCode: { not: "" } },
    select: { clientCode: true },
  });

  let max = 0;
  for (const row of rows) {
    if (!row.clientCode) continue;
    const n = parseClientSequence(row.clientCode);
    if (n !== null && n > max) max = n;
  }

  return formatClientCode(max + 1);
}

/** Backfill invalid or missing client codes for legacy rows (idempotent). */
export async function ensureAllClientsHaveCodes() {
  const all = await prisma.client.findMany({
    select: { id: true, clientCode: true },
    orderBy: { createdAt: "asc" },
  });

  const missing = all.filter((c) => !c.clientCode || !parseClientSequence(c.clientCode));
  if (missing.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const row of missing) {
      const code = await allocateNextClientCode(tx);
      await tx.client.update({ where: { id: row.id }, data: { clientCode: code } });
    }
  });
}

export function clientNumberFromCode(clientCode: string): string {
  const n = parseClientSequence(clientCode);
  return n !== null ? String(n).padStart(4, "0") : "0000";
}

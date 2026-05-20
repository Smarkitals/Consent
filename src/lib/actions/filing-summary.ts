"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { requireEngagementUnlocked } from "@/lib/engagement-lock";
import { bumpEngagementDocumentVersion } from "@/lib/versioning";

const money = z
  .string()
  .optional()
  .transform((s) => (s === undefined || s === "" ? null : s))
  .pipe(z.union([z.null(), z.string().regex(/^-?\d+(\.\d{1,2})?$/)]));

const summarySchema = z.object({
  regime: z.string().optional().nullable(),
  grossTotalIncome: money,
  totalDeductions: money,
  taxableIncome: money,
  taxPayable: money,
  taxesPaid: money,
  refundDue: money,
  balancePayable: money,
  notes: z.string().optional().nullable(),
});

function toDecimal(val: string | null): Prisma.Decimal | null {
  if (val === null) return null;
  return new Prisma.Decimal(val);
}

export async function upsertFilingSummaryAction(
  engagementId: string,
  input: z.infer<typeof summarySchema>
) {
  const user = await requirePermission(Permission.engagementsUpdate);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const parsed = summarySchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid filing summary" };
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ua = h.get("user-agent");

  await prisma.$transaction(async (tx) => {
    const docVersion = await bumpEngagementDocumentVersion(tx, engagementId);
    await tx.itrFilingSummary.upsert({
      where: { engagementId },
      create: {
        engagementId,
        documentVersion: docVersion,
        regime: parsed.data.regime?.trim() || null,
        grossTotalIncome: toDecimal(parsed.data.grossTotalIncome),
        totalDeductions: toDecimal(parsed.data.totalDeductions),
        taxableIncome: toDecimal(parsed.data.taxableIncome),
        taxPayable: toDecimal(parsed.data.taxPayable),
        taxesPaid: toDecimal(parsed.data.taxesPaid),
        refundDue: toDecimal(parsed.data.refundDue),
        balancePayable: toDecimal(parsed.data.balancePayable),
        notes: parsed.data.notes?.trim() || null,
      },
      update: {
        documentVersion: docVersion,
        regime: parsed.data.regime?.trim() || null,
        grossTotalIncome: toDecimal(parsed.data.grossTotalIncome),
        totalDeductions: toDecimal(parsed.data.totalDeductions),
        taxableIncome: toDecimal(parsed.data.taxableIncome),
        taxPayable: toDecimal(parsed.data.taxPayable),
        taxesPaid: toDecimal(parsed.data.taxesPaid),
        refundDue: toDecimal(parsed.data.refundDue),
        balancePayable: toDecimal(parsed.data.balancePayable),
        notes: parsed.data.notes?.trim() || null,
      },
    });
  });

  await writeAuditLog(
    { entityType: "ItrFilingSummary", entityId: engagementId, action: "FILING_SUMMARY_UPSERTED" },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath(`/admin/engagements/${engagementId}`);
  return { ok: true as const };
}

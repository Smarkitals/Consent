"use server";

import { prisma } from "@/lib/prisma";

export type PublicVerificationResult = {
  ok: true;
  assessmentYear: string;
  approvedAt: string;
  clientName: string;
  approvalStatus: string;
  documentVersion: number;
};

export async function verifyPublicCodeAction(code: string): Promise<
  | PublicVerificationResult
  | { ok: false; error: string }
> {
  const trimmed = code.trim().toUpperCase();
  if (trimmed.length < 6) return { ok: false, error: "Enter a valid verification code." };

  const engagement = await prisma.itrEngagement.findFirst({
    where: {
      publicVerificationCode: trimmed,
      approvalLocked: true,
      approvalStatus: "APPROVED",
    },
    include: { client: true },
  });

  if (!engagement) return { ok: false, error: "No approved record found for this code." };

  return {
    ok: true,
    assessmentYear: engagement.assessmentYear,
    approvedAt: engagement.approvedAt!.toISOString(),
    clientName: engagement.client.name,
    approvalStatus: engagement.approvalStatus,
    documentVersion: engagement.approvedDocumentVersion ?? engagement.documentVersion,
  };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ConsentEmailStatus, ApprovalStatus, Prisma } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { requireStaffUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { allocateNextEngagementCode } from "@/lib/engagement-code";
import { formatEngagementReference } from "@/lib/engagement-reference";

function requestMeta() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip"),
    ua: h.get("user-agent"),
  };
}

function revalidateEngagementPaths(engagementId: string, clientId: string) {
  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/admin/clients/${clientId}`);
}

const revokeSchema = z.object({
  engagementId: z.string().min(1),
  reason: z.string().min(3).max(4000),
});

/**
 * Revokes an engagement (administrative). Does not delete records, audit, or PDFs.
 * Invalidates open approval tokens.
 */
export async function revokeEngagementAction(input: z.infer<typeof revokeSchema>) {
  const user = await requireStaffUser();
  const parsed = revokeSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "A clear reason is required (at least 3 characters)." };

  const { engagementId, reason } = parsed.data;
  const { ip, ua } = requestMeta();

  const existing = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: {
      id: true,
      clientId: true,
      engagementCode: true,
      status: true,
      supersededById: true,
    },
  });
  if (!existing) return { ok: false as const, error: "Engagement not found." };
  if (existing.status === EngagementStatus.REVOKED) {
    return { ok: false as const, error: "This engagement is already revoked." };
  }
  if (existing.status === EngagementStatus.SUPERSEDED) {
    return { ok: false as const, error: "Cannot revoke a superseded engagement." };
  }

  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.approvalToken.updateMany({
      where: { engagementId, revokedAt: null, usedAt: null },
      data: { revokedAt: now },
    });

    await tx.itrEngagement.update({
      where: { id: engagementId },
      data: {
        status: EngagementStatus.REVOKED,
        revokedAt: now,
        revokedReason: reason.trim(),
        revokedByUserId: user.id,
      },
    });
  });

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagementId,
      action: "ENGAGEMENT_REVOKED",
      details: {
        engagementCode: existing.engagementCode,
        reason: reason.trim(),
        revokedByEmail: user.email,
      },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidateEngagementPaths(engagementId, existing.clientId);
  return { ok: true as const };
}

function buildSuccessorCreateData(
  old: {
    clientId: string;
    engagementKind: string;
    storedTemplateType: import("@prisma/client").AgreementTemplateType | null;
    assessmentYear: string;
    taxRegime: string | null;
    consentEmail: string | null;
    sentByEmail: string | null;
    sentByName: string | null;
    sentByDesignation: string | null;
    riskDeclarationText: string | null;
    clientAuthorizationText: string | null;
    filingType: string | null;
    financialYear: string | null;
    itrType: string | null;
    clientCategory: string | null;
    jurisdictionCity: string | null;
    modeOfAcceptance: string | null;
    place: string | null;
    engagementStartDate: Date | null;
    engagementStartMonth: string | null;
    engagementStartYear: string | null;
    fyEndYear: string | null;
    contactPersonName: string | null;
    businessName: string | null;
    constitutionOfBusiness: string | null;
    scopeOfEngagement: string | null;
    scopeExclusions: string | null;
    feesAndExpenses: string | null;
    outOfPocketExpenses: string | null;
    paymentTerms: string | null;
    agreementTemplateId: string | null;
    templateVersion: number;
    placeholderValues: import("@prisma/client").Prisma.JsonValue;
    templatePlaceholders: import("@prisma/client").Prisma.JsonValue;
    renderedEngagementLetter: string | null;
    engagementLetterText: string | null;
    importantDeclarationsText: string | null;
    consentClausesText: string | null;
  },
  params: {
    engagementCode: string;
    versionNumber: number;
    supersedesId: string;
    createdById: string;
  }
): Prisma.ItrEngagementUncheckedCreateInput {
  return {
    clientId: old.clientId,
    engagementCode: params.engagementCode,
    engagementKind: old.engagementKind,
    storedTemplateType: old.storedTemplateType,
    assessmentYear: old.assessmentYear,
    taxRegime: old.taxRegime,
    consentEmail: old.consentEmail,
    consentEmailStatus: ConsentEmailStatus.NOT_SENT,
    consentEmailSentAt: null,
    consentEmailError: null,
    sentByUserId: null,
    sentByEmail: old.sentByEmail,
    sentByName: old.sentByName,
    sentByDesignation: old.sentByDesignation,
    engagementReference: null,
    status: EngagementStatus.DRAFT,
    versionNumber: params.versionNumber,
    supersedesId: params.supersedesId,
    supersededById: null,
    revokedAt: null,
    revokedReason: null,
    revokedByUserId: null,
    documentVersion: 1,
    approvalStatus: ApprovalStatus.PENDING,
    approvalLocked: false,
    approvedAt: null,
    approvedDocumentVersion: null,
    riskDeclarationText: old.riskDeclarationText,
    clientAuthorizationText: old.clientAuthorizationText,
    filingType: old.filingType,
    financialYear: old.financialYear,
    itrType: old.itrType,
    clientCategory: old.clientCategory,
    jurisdictionCity: old.jurisdictionCity,
    modeOfAcceptance: old.modeOfAcceptance,
    place: old.place,
    engagementStartDate: old.engagementStartDate,
    engagementStartMonth: old.engagementStartMonth,
    engagementStartYear: old.engagementStartYear,
    fyEndYear: old.fyEndYear,
    contactPersonName: old.contactPersonName,
    businessName: old.businessName,
    constitutionOfBusiness: old.constitutionOfBusiness,
    scopeOfEngagement: old.scopeOfEngagement,
    scopeExclusions: old.scopeExclusions,
    feesAndExpenses: old.feesAndExpenses,
    acceptanceDate: null,
    outOfPocketExpenses: old.outOfPocketExpenses,
    paymentTerms: old.paymentTerms,
    agreementTemplateId: old.agreementTemplateId,
    templateVersion: old.templateVersion,
    placeholderValues: old.placeholderValues ?? Prisma.JsonNull,
    templatePlaceholders: old.templatePlaceholders ?? Prisma.JsonNull,
    renderedEngagementLetter: old.renderedEngagementLetter,
    engagementLetterText: old.engagementLetterText,
    importantDeclarationsText: old.importantDeclarationsText,
    consentClausesText: old.consentClausesText,
    approvalCertificateData: Prisma.JsonNull,
    publicVerificationCode: null,
    createdById: params.createdById,
  };
}

/** Creates a successor engagement from an approved record; marks prior as SUPERSEDED. */
export async function replaceApprovedEngagementAction(sourceEngagementId: string) {
  const user = await requireStaffUser();
  const { ip, ua } = requestMeta();

  const old = await prisma.itrEngagement.findUnique({
    where: { id: sourceEngagementId },
    include: {
      client: { select: { id: true, clientCode: true } },
      filingSummary: true,
      declarationAcceptances: true,
    },
  });

  if (!old) return { ok: false as const, error: "Engagement not found." };
  if (old.status !== EngagementStatus.APPROVED) {
    return { ok: false as const, error: "Only approved engagements can be replaced." };
  }
  if (old.supersededById) {
    return { ok: false as const, error: "This engagement has already been superseded." };
  }
  if (!old.approvalLocked || old.approvalStatus !== ApprovalStatus.APPROVED) {
    return { ok: false as const, error: "Engagement is not in a completed approval state." };
  }

  const now = new Date();
  const nextVersion = old.versionNumber + 1;

  const result = await prisma.$transaction(async (tx) => {
    const engagementCode = await allocateNextEngagementCode(tx, old.clientId, old.client.clientCode);

    await tx.approvalToken.updateMany({
      where: { engagementId: old.id, revokedAt: null, usedAt: null },
      data: { revokedAt: now },
    });

    const createData = buildSuccessorCreateData(old, {
      engagementCode,
      versionNumber: nextVersion,
      supersedesId: old.id,
      createdById: user.id,
    });

    const created = await tx.itrEngagement.create({
      data: createData,
    });

    const engagementReference = formatEngagementReference(created.id, created.assessmentYear);
    const updated = await tx.itrEngagement.update({
      where: { id: created.id },
      data: { engagementReference },
    });

    await tx.itrEngagement.update({
      where: { id: old.id },
      data: {
        status: EngagementStatus.SUPERSEDED,
        supersededById: updated.id,
      },
    });

    if (old.filingSummary) {
      const fs = old.filingSummary;
      await tx.itrFilingSummary.create({
        data: {
          engagementId: updated.id,
          documentVersion: 1,
          regime: fs.regime,
          grossTotalIncome: fs.grossTotalIncome,
          totalDeductions: fs.totalDeductions,
          taxableIncome: fs.taxableIncome,
          taxPayable: fs.taxPayable,
          taxesPaid: fs.taxesPaid,
          refundDue: fs.refundDue,
          balancePayable: fs.balancePayable,
          notes: fs.notes,
          extended: fs.extended === null ? Prisma.JsonNull : fs.extended,
        },
      });
    }

    for (const row of old.declarationAcceptances) {
      await tx.mandatoryDeclarationAcceptance.create({
        data: {
          engagementId: updated.id,
          clientId: old.clientId,
          declarationKey: row.declarationKey,
          declarationText: row.declarationText,
          accepted: false,
          acceptedAt: null,
          ipAddress: null,
          userAgent: null,
        },
      });
    }

    return { successor: updated };
  });

  const successor = result.successor;

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: old.id,
      action: "ENGAGEMENT_SUPERSEDED",
      details: {
        priorEngagementCode: old.engagementCode,
        successorId: successor.id,
        successorEngagementCode: successor.engagementCode,
        versionNumber: nextVersion,
      },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: successor.id,
      action: "ENGAGEMENT_REPLACEMENT_CREATED",
      details: {
        replacesId: old.id,
        replacesEngagementCode: old.engagementCode,
        versionNumber: nextVersion,
      },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidateEngagementPaths(old.id, old.clientId);
  revalidateEngagementPaths(successor.id, old.clientId);

  return {
    ok: true as const,
    successorId: successor.id,
    successorEngagementCode: successor.engagementCode,
  };
}

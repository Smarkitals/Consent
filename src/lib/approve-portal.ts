import { ApprovalStatus } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashApprovalToken } from "@/lib/token-hash";
import { getDeclarationsForKind, resolveDeclarationKind } from "@/lib/mandatory-declarations";
import { templateTypeForKind } from "@/lib/engagement-types";
import {
  engagementMetaFrom,
  getEngagementDisplaySubtitle,
  getEngagementDisplayTitle,
  getEngagementLetterDocumentTitle,
  getEngagementPeriodLabel,
  getEngagementShortLabel,
} from "@/lib/engagement-meta";
import {
  normalizePlaceholderValues,
  renderAgreement,
  stripFirmPlaceholderValues,
} from "@/lib/agreement-template/engine";
import { getActiveTemplate, getTemplateById } from "@/lib/agreement-template/db";
import { resolveEngagementKind } from "@/lib/engagement-agreement";
import { parseApprovalCertificateIp } from "@/lib/agreement-execution-appendix";
import { writeAuditLog, headersToAuditContext } from "@/lib/audit";

export type FilingSummaryView = {
  regime: string | null;
  grossTotalIncome: string | null;
  totalDeductions: string | null;
  taxableIncome: string | null;
  taxPayable: string | null;
  taxesPaid: string | null;
  refundDue: string | null;
  balancePayable: string | null;
  notes: string | null;
} | null;

export type DeclarationStatusView = {
  key: string;
  text: string;
  accepted: boolean;
  acceptedAt: string | null;
};

/** Shared document payload for client consent review (pending or completed). */
export type EngagementDocumentView = {
  engagementId: string;
  clientName: string;
  clientPan: string | null;
  clientPhone: string | null;
  assessmentYear: string;
  financialYear: string | null;
  documentVersion: number;
  templateVersion: number;
  filingType: string | null;
  itrType: string | null;
  taxRegime: string | null;
  clientEmail: string | null;
  engagementLetterText: string | null;
  renderedEngagementLetter: string | null;
  importantDeclarationsText: string | null;
  riskDeclarationText: string | null;
  consentClausesText: string | null;
  clientAuthorizationText: string | null;
  filingSummary: FilingSummaryView;
  mandatoryDeclarations: DeclarationStatusView[];
  allDeclarationsAccepted: boolean;
  declarationKind: "ITR" | "GST";
  letterHeading: string;
  letterSubheading: string;
  serviceLabel: string;
  periodLabel: string;
  documentTitle: string;
  businessName: string | null;
  engagementCode: string;
  /** Present only after OTP / approval; drives execution appendix on the portal. */
  electronicAcceptance: { atIso: string; ipAddress: string | null; email: string | null } | null;
};

export type ApprovePortalState =
  | { kind: "invalid"; message: string }
  | { kind: "revoked"; message: string }
  | {
      kind: "superseded";
      message: string;
      replacementEngagementId: string;
      replacementEngagementCode: string;
    }
  | {
      kind: "approved";
      verificationCode: string | null;
      approvedAt: string | null;
      approvedDocumentVersion: number;
      doc: EngagementDocumentView;
    }
  | {
      kind: "pending";
      doc: EngagementDocumentView;
    };

function dec(n: { toString(): string } | null | undefined) {
  if (n === null || n === undefined) return null;
  return n.toString();
}

function buildDeclarationViews(
  records: { declarationKey: string; declarationText: string; accepted: boolean; acceptedAt: Date | null }[],
  kind: "ITR" | "GST"
): DeclarationStatusView[] {
  return getDeclarationsForKind(kind).map((d) => {
    const r = records.find((x) => x.declarationKey === d.key);
    return {
      key: d.key,
      text: r?.declarationText ?? d.text,
      accepted: r?.accepted ?? false,
      acceptedAt: r?.acceptedAt?.toISOString() ?? null,
    };
  });
}

function buildDocumentView(e: {
  id: string;
  assessmentYear: string;
  financialYear: string | null;
  documentVersion: number;
  templateVersion: number;
  filingType: string | null;
  itrType: string | null;
  taxRegime: string | null;
  consentEmail: string | null;
  engagementLetterText: string | null;
  renderedEngagementLetter: string | null;
  importantDeclarationsText: string | null;
  riskDeclarationText: string | null;
  consentClausesText: string | null;
  clientAuthorizationText: string | null;
  client: { name: string; pan: string | null; phone: string | null; email?: string | null };
  filingSummary: {
    regime: string | null;
    grossTotalIncome: unknown;
    totalDeductions: unknown;
    taxableIncome: unknown;
    taxPayable: unknown;
    taxesPaid: unknown;
    refundDue: unknown;
    balancePayable: unknown;
    notes: string | null;
  } | null;
  engagementKind?: string | null;
  storedTemplateType?: string | null;
  agreementTemplate?: { templateType: string; templateName: string } | null;
  businessName?: string | null;
  engagementStartMonth?: string | null;
  engagementStartYear?: string | null;
  fyEndYear?: string | null;
  declarationAcceptances: {
    declarationKey: string;
    declarationText: string;
    accepted: boolean;
    acceptedAt: Date | null;
  }[];
  engagementCode: string;
  approvalLocked?: boolean;
  approvalStatus?: string;
  approvedAt?: Date | null;
  approvalCertificateData?: unknown;
  status?: string /** EngagementStatus */;
  supersededById?: string | null;
}): EngagementDocumentView {
  const fs = e.filingSummary;
  const filingType = e.filingType?.trim() || e.itrType?.trim() || fs?.regime?.trim() || null;
  const declarationKind = resolveDeclarationKind({
    engagementKind: e.engagementKind,
    templateType: e.agreementTemplate?.templateType,
  });
  const declarations = buildDeclarationViews(e.declarationAcceptances, declarationKind);
  const letter =
    e.renderedEngagementLetter?.trim() || e.engagementLetterText?.trim() || null;

  const placeholders = normalizePlaceholderValues(
    (e as { placeholderValues?: unknown }).placeholderValues ?? null
  );
  const businessName = e.businessName?.trim() || placeholders?.BUSINESS_NAME?.trim() || null;

  const approved =
    Boolean(e.approvalLocked) &&
    e.approvalStatus === ApprovalStatus.APPROVED &&
    e.approvedAt &&
    e.status !== EngagementStatus.SUPERSEDED &&
    e.status !== EngagementStatus.REVOKED;

  const electronicAcceptance =
    approved && e.approvedAt
      ? {
          atIso: e.approvedAt.toISOString(),
          ipAddress: parseApprovalCertificateIp(e.approvalCertificateData),
          email: (e.consentEmail ?? e.client.email)?.trim() || null,
        }
      : null;

  const meta = engagementMetaFrom({
    engagementKind: e.engagementKind,
    storedTemplateType: e.storedTemplateType as import("@prisma/client").AgreementTemplateType | null | undefined,
    agreementTemplateType: e.agreementTemplate?.templateType as import("@prisma/client").AgreementTemplateType | undefined,
    assessmentYear: e.assessmentYear,
    financialYear: e.financialYear,
    fyEndYear: e.fyEndYear,
    engagementStartMonth: e.engagementStartMonth,
    engagementStartYear: e.engagementStartYear,
    placeholderValues: (e as { placeholderValues?: unknown }).placeholderValues,
  });

  return {
    engagementId: e.id,
    clientName: e.client.name,
    clientPan: e.client.pan,
    clientPhone: e.client.phone,
    assessmentYear: e.assessmentYear,
    financialYear: e.financialYear,
    documentVersion: e.documentVersion,
    templateVersion: e.templateVersion,
    filingType,
    itrType: e.itrType,
    taxRegime: e.taxRegime ?? fs?.regime ?? null,
    clientEmail: e.consentEmail ?? e.client.email ?? null,
    engagementLetterText: letter,
    renderedEngagementLetter: letter,
    importantDeclarationsText: e.importantDeclarationsText,
    riskDeclarationText: e.riskDeclarationText,
    consentClausesText: e.consentClausesText,
    clientAuthorizationText: e.clientAuthorizationText,
    filingSummary: fs
      ? {
          regime: fs.regime ?? e.taxRegime ?? null,
          grossTotalIncome: dec(fs.grossTotalIncome as { toString(): string }),
          totalDeductions: dec(fs.totalDeductions as { toString(): string }),
          taxableIncome: dec(fs.taxableIncome as { toString(): string }),
          taxPayable: dec(fs.taxPayable as { toString(): string }),
          taxesPaid: dec(fs.taxesPaid as { toString(): string }),
          refundDue: dec(fs.refundDue as { toString(): string }),
          balancePayable: dec(fs.balancePayable as { toString(): string }),
          notes: fs.notes,
        }
      : null,
    mandatoryDeclarations: declarations,
    allDeclarationsAccepted: declarations.every((d) => d.accepted),
    declarationKind,
    letterHeading: getEngagementDisplayTitle(),
    letterSubheading: getEngagementDisplaySubtitle(meta),
    serviceLabel: getEngagementShortLabel(meta),
    periodLabel: getEngagementPeriodLabel(meta),
    documentTitle: getEngagementLetterDocumentTitle(meta),
    businessName,
    engagementCode: e.engagementCode,
    electronicAcceptance,
  };
}

async function ensureEngagementLetterMatchesTemplate<
  T extends {
    id: string;
    engagementCode: string;
    engagementKind: string;
    storedTemplateType?: string | null;
    agreementTemplateId: string | null;
    agreementTemplate: { templateType: string; templateName: string } | null;
    renderedEngagementLetter: string | null;
    engagementLetterText: string | null;
    placeholderValues: unknown;
    acceptanceDate: Date | null;
    approvalLocked: boolean;
  },
>(engagement: T): Promise<T> {
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType as import("@prisma/client").AgreementTemplateType | null,
    agreementTemplateType: engagement.agreementTemplate?.templateType as import("@prisma/client").AgreementTemplateType | undefined,
  });
  const letter = engagement.renderedEngagementLetter?.trim() ?? "";
  const wrongLetter =
    (kind === "GST" && /INCOME TAX RETURN FILING/i.test(letter)) ||
    (kind === "ITR" && /GST COMPLIANCE\s*&\s*RETURN FILING/i.test(letter));
  if (!wrongLetter) return engagement;

  const template = engagement.agreementTemplateId
    ? await getTemplateById(engagement.agreementTemplateId)
    : await getActiveTemplate(templateTypeForKind(kind));
  if (!template || template.templateType !== templateTypeForKind(kind)) return engagement;

  const stored = normalizePlaceholderValues(engagement.placeholderValues) ?? {};
  const editable = stripFirmPlaceholderValues(stored);
  const rendered = renderAgreement(template.templateBody, editable, {
    engagementCode: engagement.engagementCode,
    acceptanceDate: engagement.acceptanceDate,
    otpVerifiedAt: engagement.acceptanceDate,
    signed: Boolean(engagement.acceptanceDate),
  });
  return {
    ...engagement,
    renderedEngagementLetter: rendered,
    engagementLetterText: rendered,
  };
}

export async function loadApprovePortal(rawToken: string): Promise<ApprovePortalState> {
  const tokenHash = hashApprovalToken(rawToken);
  const token = await prisma.approvalToken.findFirst({
    where: { tokenHash },
    orderBy: { createdAt: "desc" },
    include: {
      engagement: {
        include: {
          client: true,
          agreementTemplate: { select: { templateType: true, templateName: true } },
          filingSummary: true,
          declarationAcceptances: true,
        },
      },
    },
  });

  if (!token) {
    return { kind: "invalid", message: "This approval link is not valid." };
  }

  const e = await ensureEngagementLetterMatchesTemplate(token.engagement);

  if (e.status === EngagementStatus.REVOKED) {
    return {
      kind: "revoked",
      message:
        "This engagement has been revoked. Digital consent can no longer be completed through this link. Please contact Smarkitals Strategist LLP if you need assistance.",
    };
  }

  if (e.status === EngagementStatus.SUPERSEDED && e.supersededById) {
    const succ = await prisma.itrEngagement.findUnique({
      where: { id: e.supersededById },
      select: { id: true, engagementCode: true },
    });
    return {
      kind: "superseded",
      message:
        "This engagement has been superseded by a newer version. Please use the consent link from your latest email from Smarkitals Strategist LLP.",
      replacementEngagementId: succ?.id ?? e.supersededById,
      replacementEngagementCode: succ?.engagementCode ?? e.supersededById,
    };
  }

  const doc = buildDocumentView(e);

  if (e.approvalLocked && e.approvalStatus === "APPROVED") {
    return {
      kind: "approved",
      verificationCode: e.publicVerificationCode,
      approvedAt: e.approvedAt ? e.approvedAt.toISOString() : null,
      approvedDocumentVersion: e.approvedDocumentVersion ?? e.documentVersion,
      doc,
    };
  }

  const now = new Date();
  if (token.revokedAt) {
    return {
      kind: "invalid",
      message: "This link has been revoked. Please contact Smarkitals Strategist LLP for a new consent link.",
    };
  }
  if (token.expiresAt <= now) {
    return {
      kind: "invalid",
      message: "This link has expired. Please request a fresh consent link from your advisor.",
    };
  }
  if (token.usedAt) {
    return { kind: "invalid", message: "This link has already been used." };
  }

  const linkOpened = await prisma.auditLog.findFirst({
    where: {
      engagementId: e.id,
      eventType: "APPROVAL_LINK_OPENED",
    },
    select: { id: true },
  });

  if (!linkOpened) {
    const h = headers();
    await writeAuditLog(
      {
        eventType: "APPROVAL_LINK_OPENED",
        entityType: "ItrEngagement",
        entityId: e.id,
        clientId: e.clientId,
        engagementId: e.id,
        metadata: { approvalTokenId: token.id },
      },
      headersToAuditContext(h)
    );
  }

  return { kind: "pending", doc };
}

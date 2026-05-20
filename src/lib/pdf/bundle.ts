import { ApprovalStatus, EmailOtpLogStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashApprovalToken } from "@/lib/token-hash";
import { resolveFinancialYear, resolveTaxRegime, type EngagementForEmail } from "@/lib/consent-email-payload";
import {
  engagementMetaFrom,
  getEngagementLetterDocumentTitle,
  getEngagementPeriodLabel,
  getEngagementShortLabel,
  resolveEngagementKindFromMeta,
} from "@/lib/engagement-meta";
import { maskEmail } from "@/lib/otp/mask-email";
import type { Prisma } from "@prisma/client";

export type PdfDeclarationRow = {
  key: string;
  text: string;
  accepted: boolean;
  acceptedAt: Date | null;
  ipAddress: string | null;
  userAgent: string | null;
};

export type PdfAuditRow = {
  createdAt: Date;
  action: string;
  ipAddress: string | null;
  userAgent: string | null;
  actorEmail: string | null;
  details: Prisma.JsonValue;
};

export type PdfCertificateData = {
  approvedAt?: string;
  verificationCode?: string;
  maskedEmail?: string;
  otpVerifiedAt?: string;
  consentRecordedAt?: string;
  approvalIpAddress?: string | null;
  approvalUserAgent?: string | null;
  serviceName?: string;
  financialYear?: string;
  taxRegime?: string;
  clientCode?: string;
  engagementCode?: string;
};

export type PdfEngagementBundle = {
  engagement: {
    id: string;
    engagementCode: string;
    assessmentYear: string;
    financialYear: string | null;
    taxRegime: string | null;
    approvedAt: Date | null;
    documentVersion: number;
    approvedDocumentVersion: number | null;
    publicVerificationCode: string | null;
    renderedEngagementLetter: string | null;
    consentEmail: string | null;
    createdAt: Date;
    approvalCertificateData: PdfCertificateData | null;
  };
  client: {
    id: string;
    name: string;
    clientCode: string;
    email: string;
    pan: string | null;
  };
  /** Business / trading name when set (e.g. GST), else same as client.name */
  clientDisplayName: string;
  serviceName: string;
  documentTitle: string;
  periodLabel: string;
  financialYear: string;
  taxRegime: string;
  isGst: boolean;
  maskedEmail: string;
  approvalIpAddress: string | null;
  approvalUserAgent: string | null;
  otpVerifiedAt: Date | null;
  declarations: PdfDeclarationRow[];
  auditLogs: PdfAuditRow[];
};

const engagementInclude = {
  client: true,
  agreementTemplate: { select: { templateName: true, templateType: true } },
  declarationAcceptances: { orderBy: { declarationKey: "asc" as const } },
  emailOtpLogs: {
    where: { status: EmailOtpLogStatus.VERIFIED },
    orderBy: { verifiedAt: "desc" as const },
    take: 1,
  },
} as const;

function parseCertificate(raw: Prisma.JsonValue | null): PdfCertificateData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as PdfCertificateData;
}

function buildBundle(
  engagement: Awaited<ReturnType<typeof fetchEngagementById>>
): PdfEngagementBundle | null {
  if (!engagement) return null;
  if (!engagement.approvalLocked || engagement.approvalStatus !== ApprovalStatus.APPROVED) {
    return null;
  }

  const cert = parseCertificate(engagement.approvalCertificateData);
  const clientEmail = engagement.consentEmail ?? engagement.client.email;
  const verifiedOtp = engagement.emailOtpLogs[0] ?? null;
  const forEmail = engagement as unknown as EngagementForEmail;
  const meta = engagementMetaFrom({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
    assessmentYear: engagement.assessmentYear,
    financialYear: engagement.financialYear,
    fyEndYear: engagement.fyEndYear,
    engagementStartMonth: engagement.engagementStartMonth,
    engagementStartYear: engagement.engagementStartYear,
    placeholderValues: engagement.placeholderValues,
  });

  return {
    engagement: {
      id: engagement.id,
      engagementCode: engagement.engagementCode,
      assessmentYear: engagement.assessmentYear,
      financialYear: engagement.financialYear,
      taxRegime: engagement.taxRegime,
      approvedAt: engagement.approvedAt,
      documentVersion: engagement.documentVersion,
      approvedDocumentVersion: engagement.approvedDocumentVersion,
      publicVerificationCode: engagement.publicVerificationCode,
      renderedEngagementLetter: engagement.renderedEngagementLetter,
      consentEmail: engagement.consentEmail,
      createdAt: engagement.createdAt,
      approvalCertificateData: cert,
    },
    client: {
      id: engagement.clientId,
      name: engagement.client.name,
      clientCode: engagement.client.clientCode,
      email: engagement.client.email,
      pan: engagement.client.pan,
    },
    clientDisplayName:
      engagement.businessName?.trim() || engagement.client.name,
    serviceName: cert?.serviceName ?? getEngagementShortLabel(meta),
    documentTitle: getEngagementLetterDocumentTitle(meta),
    periodLabel: getEngagementPeriodLabel(meta),
    financialYear: cert?.financialYear ?? resolveFinancialYear(forEmail),
    taxRegime: cert?.taxRegime ?? resolveTaxRegime(forEmail),
    isGst: resolveEngagementKindFromMeta(meta) === "GST",
    maskedEmail: cert?.maskedEmail ?? maskEmail(clientEmail),
    approvalIpAddress: cert?.approvalIpAddress ?? verifiedOtp?.ipAddress ?? null,
    approvalUserAgent: cert?.approvalUserAgent ?? verifiedOtp?.userAgent ?? null,
    otpVerifiedAt: verifiedOtp?.verifiedAt ?? engagement.approvedAt,
    declarations: engagement.declarationAcceptances.map((d) => ({
      key: d.declarationKey,
      text: d.declarationText,
      accepted: d.accepted,
      acceptedAt: d.acceptedAt,
      ipAddress: d.ipAddress,
      userAgent: d.userAgent,
    })),
    auditLogs: [],
  };
}

async function fetchEngagementById(id: string) {
  return prisma.itrEngagement.findUnique({
    where: { id },
    include: engagementInclude,
  });
}

async function attachAuditLogs(bundle: PdfEngagementBundle): Promise<PdfEngagementBundle> {
  const logs = await prisma.auditLog.findMany({
    where: { entityType: "ItrEngagement", entityId: bundle.engagement.id },
    orderBy: { createdAt: "asc" },
    take: 500,
    include: { user: { select: { email: true } } },
  });

  return {
    ...bundle,
    auditLogs: logs.map((l) => ({
      createdAt: l.createdAt,
      action: l.eventType || l.action,
      ipAddress: l.ipAddress,
      userAgent: l.userAgent,
      actorEmail: l.performedByEmail ?? l.user?.email ?? null,
      details: (l.metadata ?? l.details) ?? {},
    })),
  };
}

export async function loadPdfBundleForAdmin(engagementId: string): Promise<PdfEngagementBundle | null> {
  const engagement = await fetchEngagementById(engagementId);
  const bundle = buildBundle(engagement);
  if (!bundle) return null;
  return attachAuditLogs(bundle);
}

export async function loadPdfBundleForClient(rawToken: string): Promise<PdfEngagementBundle | null> {
  const tokenHash = hashApprovalToken(rawToken);
  const token = await prisma.approvalToken.findFirst({
    where: { tokenHash },
    include: { engagement: { include: engagementInclude } },
  });
  if (!token) return null;

  const bundle = buildBundle(token.engagement);
  if (!bundle) return null;
  return attachAuditLogs(bundle);
}

export function pdfFilename(bundle: PdfEngagementBundle, suffix: string): string {
  const code = bundle.engagement.engagementCode.replace(/[^a-zA-Z0-9-]/g, "");
  return `${code}-${suffix}.pdf`;
}

import type { AgreementTemplate, Client, ItrEngagement } from "@prisma/client";
import type { StaffProfile } from "@/lib/auth/admin-session";
import type { ConsentEmailTemplateData } from "@/lib/email/templates/consent-email";
import { deriveFinancialYear, normalizePlaceholderValues } from "@/lib/agreement-template/engine";
import { resolveEngagementKind } from "@/lib/engagement-agreement";
import { resolveEmployeeIdentity } from "@/lib/employee-identity";
import {
  engagementMetaFrom,
  getEngagementEmailPeriod,
  getEngagementShortLabel,
} from "@/lib/engagement-meta";
import { getSiteUrl } from "@/lib/site-url";

const CONSENT_CONTACT_PHONE = "+91-9773946072";

export type EngagementForEmail = ItrEngagement & {
  client: Client;
  agreementTemplate?: AgreementTemplate | null;
};

function metaFromEngagement(engagement: EngagementForEmail) {
  return engagementMetaFrom({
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
}

export function resolveServiceName(engagement: EngagementForEmail): string {
  return getEngagementShortLabel(metaFromEngagement(engagement));
}

export function resolveFinancialYear(engagement: EngagementForEmail): string {
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
  });
  if (kind === "GST") return "";
  if (engagement.financialYear?.trim()) return engagement.financialYear.trim();
  return deriveFinancialYear(engagement.assessmentYear);
}

export function resolveTaxRegime(engagement: EngagementForEmail): string {
  return engagement.taxRegime?.trim() || "As applicable";
}

export function resolveGstEngagementPeriod(engagement: EngagementForEmail): string {
  return getEngagementEmailPeriod(metaFromEngagement(engagement));
}

export function resolveConsentEmailClientName(engagement: EngagementForEmail): string {
  const business = engagement.businessName?.trim();
  if (business) return business;
  const placeholders = normalizePlaceholderValues(engagement.placeholderValues);
  return placeholders?.BUSINESS_NAME?.trim() || engagement.client.name;
}

export function buildConsentEmailTemplateData(
  engagement: EngagementForEmail,
  consentLink: string,
  staff?: StaffProfile | null
): ConsentEmailTemplateData {
  const employee = resolveEmployeeIdentity(staff);
  const meta = metaFromEngagement(engagement);
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
  });

  const isGst = kind === "GST";

  return {
    variant: isGst ? "GST" : "ITR",
    logoUrl: `${getSiteUrl()}/logo.png`,
    clientName: resolveConsentEmailClientName(engagement),
    serviceName: getEngagementShortLabel(meta),
    financialYear: isGst ? "" : resolveFinancialYear(engagement),
    regime: isGst ? "" : resolveTaxRegime(engagement),
    engagementPeriod: getEngagementEmailPeriod(meta),
    consentLink,
    employeeName: employee.employeeName,
    employeeDesignation: employee.employeeDesignation,
    employeeEmail: employee.employeeEmail,
    employeePhone: CONSENT_CONTACT_PHONE,
    currentYear: String(new Date().getFullYear()),
  };
}

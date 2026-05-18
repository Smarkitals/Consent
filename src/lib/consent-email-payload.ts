import type { AgreementTemplate, Client, ItrEngagement } from "@prisma/client";
import type { StaffProfile } from "@/lib/auth/admin-session";
import type { ConsentEmailTemplateData } from "@/lib/email/templates/consent-email";
import { deriveFinancialYear } from "@/lib/agreement-template/engine";
import { engagementTypeLabel } from "@/lib/engagement-types";
import { resolveEngagementKind } from "@/lib/engagement-agreement";
import { resolveEmployeeIdentity } from "@/lib/employee-identity";
import { normalizePlaceholderValues } from "@/lib/agreement-template/engine";

const CONSENT_CONTACT_PHONE = "+91-9773946072";

export type EngagementForEmail = ItrEngagement & {
  client: Client;
  agreementTemplate?: AgreementTemplate | null;
};

export function resolveServiceName(engagement: EngagementForEmail): string {
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
  });
  return engagementTypeLabel(kind);
}

export function resolveFinancialYear(engagement: EngagementForEmail): string {
  if (engagement.engagementKind === "GST" || engagement.storedTemplateType === "GST_ENGAGEMENT") {
    return "";
  }
  if (engagement.financialYear?.trim()) return engagement.financialYear.trim();
  return deriveFinancialYear(engagement.assessmentYear);
}

export function resolveTaxRegime(engagement: EngagementForEmail): string {
  return engagement.taxRegime?.trim() || "As applicable";
}

export function resolveGstEngagementPeriod(engagement: EngagementForEmail): string {
  const placeholders = normalizePlaceholderValues(engagement.placeholderValues);
  const month =
    engagement.engagementStartMonth?.trim() ||
    placeholders?.ENGAGEMENT_START_MONTH?.trim() ||
    "";
  const year =
    engagement.engagementStartYear?.trim() ||
    placeholders?.ENGAGEMENT_START_YEAR?.trim() ||
    "";
  const fyEnd =
    engagement.fyEndYear?.trim() || placeholders?.FY_END_YEAR?.trim() || "";
  if (month && year && fyEnd) {
    return `From ${month} ${year} to FY ending 31 March ${fyEnd}`;
  }
  if (fyEnd) return `FY ending 31 March ${fyEnd}`;
  return engagement.assessmentYear?.trim() || "As applicable";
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
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
  });

  const isGst = kind === "GST";

  return {
    variant: isGst ? "GST" : "ITR",
    clientName: resolveConsentEmailClientName(engagement),
    serviceName: resolveServiceName(engagement),
    financialYear: isGst ? resolveGstEngagementPeriod(engagement) : resolveFinancialYear(engagement),
    regime: isGst ? "" : resolveTaxRegime(engagement),
    engagementPeriod: isGst ? resolveGstEngagementPeriod(engagement) : undefined,
    consentLink,
    employeeName: employee.employeeName,
    employeeDesignation: employee.employeeDesignation,
    employeeEmail: employee.employeeEmail,
    employeePhone: CONSENT_CONTACT_PHONE,
    currentYear: String(new Date().getFullYear()),
  };
}

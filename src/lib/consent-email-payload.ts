import type { AgreementTemplate, Client, ItrEngagement } from "@prisma/client";
import type { StaffProfile } from "@/lib/auth/admin-session";
import type { ConsentEmailTemplateData } from "@/lib/email/templates/consent-email";
import { deriveFinancialYear } from "@/lib/agreement-template/engine";
import { resolveEmployeeIdentity } from "@/lib/employee-identity";

const DEFAULT_SERVICE_NAME = "Income Tax Return Filing";
const CONSENT_CONTACT_PHONE = "+91-9773946072";

export type EngagementForEmail = ItrEngagement & {
  client: Client;
  agreementTemplate?: AgreementTemplate | null;
};

export function resolveServiceName(engagement: EngagementForEmail): string {
  const name = engagement.agreementTemplate?.templateName?.trim();
  if (name) return name;
  const filing = engagement.filingType?.trim() || engagement.itrType?.trim();
  if (filing) return filing;
  return DEFAULT_SERVICE_NAME;
}

export function resolveFinancialYear(engagement: EngagementForEmail): string {
  if (engagement.financialYear?.trim()) return engagement.financialYear.trim();
  return deriveFinancialYear(engagement.assessmentYear);
}

export function resolveTaxRegime(engagement: EngagementForEmail): string {
  return engagement.taxRegime?.trim() || "As applicable";
}

export function buildConsentEmailTemplateData(
  engagement: EngagementForEmail,
  consentLink: string,
  staff?: StaffProfile | null
): ConsentEmailTemplateData {
  const employee = resolveEmployeeIdentity(staff);
  return {
    clientName: engagement.client.name,
    serviceName: resolveServiceName(engagement),
    financialYear: resolveFinancialYear(engagement),
    regime: resolveTaxRegime(engagement),
    consentLink,
    employeeName: employee.employeeName,
    employeeDesignation: employee.employeeDesignation,
    employeeEmail: employee.employeeEmail,
    employeePhone: CONSENT_CONTACT_PHONE,
    currentYear: String(new Date().getFullYear()),
  };
}

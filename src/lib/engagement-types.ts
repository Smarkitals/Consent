import type { AgreementTemplateType, PlaceholderFieldConfig } from "@/lib/agreement-template/types";

export const ENGAGEMENT_TYPE_OPTIONS = [
  { label: "Income Tax Return Filing", templateType: "ITR_ENGAGEMENT" as const, kind: "ITR" as const },
  {
    label: "GST Compliance & Return Filing",
    templateType: "GST_ENGAGEMENT" as const,
    kind: "GST" as const,
  },
] as const;

export type EngagementKind = (typeof ENGAGEMENT_TYPE_OPTIONS)[number]["kind"];

export function templateTypeForKind(kind: EngagementKind): AgreementTemplateType {
  return kind === "GST" ? "GST_ENGAGEMENT" : "ITR_ENGAGEMENT";
}

export function kindFromTemplateType(templateType: AgreementTemplateType): EngagementKind {
  return templateType === "GST_ENGAGEMENT" ? "GST" : "ITR";
}

export function engagementTypeLabel(kind: EngagementKind): string {
  return ENGAGEMENT_TYPE_OPTIONS.find((o) => o.kind === kind)?.label ?? kind;
}

/** Placeholder keys shown per engagement kind (client + shared always included). */
export const ITR_PLACEHOLDER_KEYS = new Set([
  "CLIENT_NAME",
  "CLIENT_SALUTATION",
  "CLIENT_ADDRESS",
  "CLIENT_EMAIL",
  "CLIENT_PHONE",
  "CLIENT_PAN",
  "CLIENT_GSTIN",
  "ASSESSMENT_YEAR",
  "FINANCIAL_YEAR",
  "ITR_TYPE",
  "TAX_REGIME",
  "CLIENT_CATEGORY",
  "GST_APPLICABILITY",
  "ENGAGEMENT_SCOPE",
  "ENGAGEMENT_DATE",
  "AGREEMENT_DATE",
  "PROFESSIONAL_FEES",
  "BILLING_TERMS",
  "PAYMENT_TERMS",
  "AUTHORITY_AND_LEGAL",
  "MODE_OF_ACCEPTANCE",
  "JURISDICTION_CITY",
  "PLACE",
  "ACCEPTANCE_DATE",
  "TEMPLATE_VERSION",
]);

/** GST form keys — ACCEPTANCE_DATE is set on OTP verify, not at creation. */
export const GST_PLACEHOLDER_KEYS = new Set([
  "CLIENT_NAME",
  "CONTACT_PERSON_NAME",
  "BUSINESS_NAME",
  "CONSTITUTION_OF_BUSINESS",
  "CLIENT_ADDRESS",
  "CLIENT_EMAIL",
  "CLIENT_PHONE",
  "CLIENT_PAN",
  "CLIENT_GSTIN",
  "ENGAGEMENT_DATE",
  "ENGAGEMENT_START_MONTH",
  "ENGAGEMENT_START_YEAR",
  "FY_END_YEAR",
  "SCOPE_OF_ENGAGEMENT",
  "SCOPE_EXCLUSIONS",
  "FEES_AND_EXPENSES",
  "PROFESSIONAL_FEES",
  "GST_APPLICABILITY",
  "OUT_OF_POCKET_EXPENSES",
  "PAYMENT_TERMS",
  "MODE_OF_ACCEPTANCE",
  "JURISDICTION_CITY",
  "PLACE",
  "TEMPLATE_VERSION",
]);

export function placeholderKeysForKind(kind: EngagementKind): Set<string> {
  return kind === "GST" ? GST_PLACEHOLDER_KEYS : ITR_PLACEHOLDER_KEYS;
}

export function filterPlaceholderFieldsForKind(
  fields: PlaceholderFieldConfig[],
  kind: EngagementKind
): PlaceholderFieldConfig[] {
  const keys = placeholderKeysForKind(kind);
  return fields.filter((f) => keys.has(f.key));
}

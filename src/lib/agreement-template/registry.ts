import { ACCEPTANCE_DEFAULTS, DROPDOWN_OPTIONS } from "./defaults";
import { isFirmLockedPlaceholder } from "./firm-keys";
import type { PlaceholderFieldConfig, PlaceholderSectionKey } from "./types";

type RegistryEntry = Omit<PlaceholderFieldConfig, "key">;

/** Known placeholder metadata — firm identity is fixed in @/lib/firm-profile.ts. */
export const PLACEHOLDER_REGISTRY: Record<string, RegistryEntry> = {
  CLIENT_NAME: { label: "Client name", section: "client", inputType: "text", required: true },
  CLIENT_SALUTATION: { label: "Client salutation", section: "client", inputType: "text", required: false },
  CLIENT_ADDRESS: { label: "Client address", section: "client", inputType: "textarea", required: false },
  CLIENT_EMAIL: { label: "Client email", section: "client", inputType: "email", required: true },
  CLIENT_PHONE: { label: "Client phone", section: "client", inputType: "tel", required: false },
  CLIENT_PAN: { label: "Client PAN", section: "client", inputType: "text", required: false },
  CLIENT_GSTIN: { label: "Client GSTIN", section: "client", inputType: "text", required: false },
  CONTACT_PERSON_NAME: {
    label: "Contact person name",
    section: "client",
    inputType: "text",
    required: true,
  },
  BUSINESS_NAME: { label: "Business name", section: "client", inputType: "text", required: true },
  CONSTITUTION_OF_BUSINESS: {
    label: "Constitution of business",
    section: "client",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.CONSTITUTION_OF_BUSINESS],
  },

  ASSESSMENT_YEAR: {
    label: "Assessment year",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.ASSESSMENT_YEAR],
  },
  FINANCIAL_YEAR: {
    label: "Financial year",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.FINANCIAL_YEAR],
  },
  ITR_TYPE: {
    label: "ITR type",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.ITR_TYPE],
  },
  TAX_REGIME: {
    label: "Tax regime",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.TAX_REGIME],
    defaultValue: "New Regime",
  },
  CLIENT_CATEGORY: {
    label: "Client category",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.CLIENT_CATEGORY],
  },
  GST_APPLICABILITY: {
    label: "GST applicability",
    section: "engagement",
    inputType: "select",
    required: false,
    dropdownOptions: [...DROPDOWN_OPTIONS.GST_APPLICABILITY],
  },
  ENGAGEMENT_SCOPE: {
    label: "Scope of engagement",
    section: "engagement",
    inputType: "textarea",
    required: true,
    defaultValue:
      "Compilation of income, deductions, and tax computation; preparation of return; filing on the Income Tax portal upon your recorded digital consent.",
  },
  ENGAGEMENT_DATE: {
    label: "Engagement date",
    section: "engagement",
    inputType: "date",
    required: true,
  },
  ENGAGEMENT_START_DATE: {
    label: "Engagement start date",
    section: "engagement",
    inputType: "date",
    required: false,
  },
  ENGAGEMENT_START_MONTH: {
    label: "Engagement start month",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.ENGAGEMENT_START_MONTH],
  },
  ENGAGEMENT_START_YEAR: {
    label: "Engagement start year",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: [...DROPDOWN_OPTIONS.ENGAGEMENT_START_YEAR],
  },
  SCOPE_OF_ENGAGEMENT: {
    label: "Scope of engagement",
    section: "engagement",
    inputType: "textarea",
    required: true,
  },
  SCOPE_EXCLUSIONS: {
    label: "Scope exclusions",
    section: "engagement",
    inputType: "textarea",
    required: true,
  },
  FEES_AND_EXPENSES: {
    label: "Fees and expenses",
    section: "fees",
    inputType: "textarea",
    required: true,
  },
  FY_END_YEAR: {
    label: "Financial year ending year",
    section: "engagement",
    inputType: "select",
    required: true,
    dropdownOptions: ["2023", "2024", "2025", "2026", "2027"],
  },
  OUT_OF_POCKET_EXPENSES: {
    label: "Out-of-pocket expenses",
    section: "fees",
    inputType: "text",
    required: false,
    defaultValue: "At actuals with prior intimation where practicable",
  },
  PAYMENT_TERMS: {
    label: "Payment terms",
    section: "fees",
    inputType: "textarea",
    required: true,
    defaultValue: "As per invoice; payable within the agreed credit period.",
  },
  ACCEPTANCE_DATE: {
    label: "Acceptance date",
    section: "acceptance",
    inputType: "date",
    required: false,
  },
  AGREEMENT_DATE: {
    label: "Agreement date",
    section: "engagement",
    inputType: "date",
    required: true,
  },

  PROFESSIONAL_FEES: {
    label: "Professional fees",
    section: "fees",
    inputType: "text",
    required: true,
    defaultValue: "As agreed separately in writing",
  },
  BILLING_TERMS: {
    label: "Billing terms",
    section: "fees",
    inputType: "textarea",
    required: true,
    defaultValue: "As per invoice issued by the Firm; payable within the agreed credit period.",
  },

  AUTHORITY_AND_LEGAL: {
    label: "Authority and legal clauses",
    section: "authority",
    inputType: "textarea",
    required: true,
    defaultValue:
      "You authorize the Firm to prepare and file the return based on information and confirmations provided by you. The Firm does not verify underlying documents unless expressly agreed in writing.",
  },

  MODE_OF_ACCEPTANCE: {
    label: "Mode of acceptance",
    section: "acceptance",
    inputType: "select",
    required: true,
    defaultValue: ACCEPTANCE_DEFAULTS.MODE_OF_ACCEPTANCE,
    dropdownOptions: [...DROPDOWN_OPTIONS.MODE_OF_ACCEPTANCE],
  },
  JURISDICTION_CITY: {
    label: "Jurisdiction city",
    section: "acceptance",
    inputType: "select",
    required: true,
    defaultValue: ACCEPTANCE_DEFAULTS.JURISDICTION_CITY,
    dropdownOptions: [...DROPDOWN_OPTIONS.JURISDICTION_CITY],
  },
  PLACE: {
    label: "Place",
    section: "acceptance",
    inputType: "select",
    required: true,
    defaultValue: ACCEPTANCE_DEFAULTS.PLACE,
    dropdownOptions: [...DROPDOWN_OPTIONS.PLACE],
  },

  TEMPLATE_VERSION: {
    label: "Template version",
    section: "other",
    inputType: "text",
    required: false,
  },
};

const SECTION_KEYWORDS: { section: PlaceholderSectionKey; patterns: RegExp[] }[] = [
  { section: "firm", patterns: [/^FIRM_/, /^AUTHORIZED_SIGNATORY/, /^LLP/i] },
  { section: "client", patterns: [/^CLIENT_/] },
  {
    section: "engagement",
    patterns: [/^ASSESSMENT_/, /^FINANCIAL_/, /^ITR_/, /^GST_/, /^ENGAGEMENT_/, /^AGREEMENT_/, /^SCOPE/],
  },
  { section: "fees", patterns: [/^FEE/, /^BILLING/, /^PROFESSIONAL_/] },
  { section: "authority", patterns: [/^AUTHORITY/, /^LEGAL/, /^JURISDICTION/] },
  { section: "acceptance", patterns: [/^MODE_OF_/, /^PLACE$/, /^ACCEPTANCE/] },
];

function inferSection(key: string): PlaceholderSectionKey {
  for (const { section, patterns } of SECTION_KEYWORDS) {
    if (patterns.some((p) => p.test(key))) return section;
  }
  return "other";
}

function humanizeKey(key: string): string {
  return key
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}

/** Build field config for a single placeholder key. */
export function configForPlaceholderKey(key: string): PlaceholderFieldConfig {
  if (isFirmLockedPlaceholder(key)) {
    return {
      key,
      label: humanizeKey(key),
      section: "firm",
      inputType: "text",
      required: false,
    };
  }
  const known = PLACEHOLDER_REGISTRY[key];
  if (known) return { key, ...known };

  const dropdown = DROPDOWN_OPTIONS[key as keyof typeof DROPDOWN_OPTIONS];
  return {
    key,
    label: humanizeKey(key),
    section: inferSection(key),
    inputType: dropdown ? "select" : key.includes("ADDRESS") || key.includes("SCOPE") || key.includes("TERMS") ? "textarea" : "text",
    required: false,
    dropdownOptions: dropdown ? [...dropdown] : undefined,
  };
}

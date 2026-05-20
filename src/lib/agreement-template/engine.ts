import { getFirmInjectionValues } from "@/lib/firm-profile";
import { validateEngagementEmail } from "@/lib/validation/email";
import { ACCEPTANCE_DEFAULTS } from "./defaults";
import {
  buildGstDefaultFeesAndExpenses,
  GST_DEFAULT_SCOPE_EXCLUSIONS,
  GST_DEFAULT_SCOPE_OF_ENGAGEMENT,
} from "@/lib/gst-template-defaults";
import { filterEditablePlaceholderKeys, isFirmLockedPlaceholder, isNonEditablePlaceholder } from "./firm-keys";
import {
  buildSystemPlaceholderValues,
  stripSystemPlaceholderValues,
  type SystemPlaceholderContext,
} from "./system-placeholders";
import { configForPlaceholderKey } from "./registry";
import type {
  AgreementTemplateRecord,
  PlaceholderFieldConfig,
  PlaceholderSectionKey,
  PlaceholderValues,
} from "./types";
import { PLACEHOLDER_SECTION_LABELS, PLACEHOLDER_SECTION_ORDER } from "./types";

const PLACEHOLDER_REGEX = /\{\{([A-Z][A-Z0-9_]*)\}\}/g;

/** Extract unique placeholder keys from template body (UPPER_SNAKE_CASE only). */
export function extractPlaceholderKeys(templateBody: string): string[] {
  const keys = new Set<string>();
  let m: RegExpExecArray | null;
  const re = new RegExp(PLACEHOLDER_REGEX.source, "g");
  while ((m = re.exec(templateBody)) !== null) {
    keys.add(m[1]);
  }
  return Array.from(keys).sort();
}

/** Keys that may appear in admin forms (excludes firm profile). */
export function extractEditablePlaceholderKeys(templateBody: string): string[] {
  return filterEditablePlaceholderKeys(extractPlaceholderKeys(templateBody));
}

/** Build field configs for admin-editable placeholders only. */
export function buildPlaceholderFields(
  templateBody: string,
  storedConfigs?: PlaceholderFieldConfig[] | null
): PlaceholderFieldConfig[] {
  const keys = extractEditablePlaceholderKeys(templateBody);
  const storedMap = new Map(storedConfigs?.map((c) => [c.key, c]) ?? []);

  return keys
    .filter((key) => !isNonEditablePlaceholder(key))
    .map((key) => {
      const stored = storedMap.get(key);
      const base = configForPlaceholderKey(key);
      if (!stored) return base;
      return {
        ...base,
        ...stored,
        key,
        section: stored.section === "firm" ? base.section : stored.section,
        dropdownOptions: stored.dropdownOptions ?? base.dropdownOptions,
      };
    })
    .filter((f) => f.section !== "firm");
}

export function groupFieldsBySection(
  fields: PlaceholderFieldConfig[]
): { section: PlaceholderSectionKey; label: string; fields: PlaceholderFieldConfig[] }[] {
  const editable = fields.filter((f) => f.section !== "firm" && !isNonEditablePlaceholder(f.key));
  return PLACEHOLDER_SECTION_ORDER.filter((s) => s !== "firm")
    .map((section) => ({
      section,
      label: PLACEHOLDER_SECTION_LABELS[section],
      fields: editable.filter((f) => f.section === section),
    }))
    .filter((g) => g.fields.length > 0);
}

export type ClientContext = {
  name: string;
  email: string;
  phone?: string | null;
  pan?: string | null;
};

export function deriveFinancialYear(assessmentYear: string): string {
  const m = assessmentYear.trim().match(/^(\d{4})-(\d{2,4})$/);
  if (!m) return assessmentYear;
  const start = parseInt(m[1], 10);
  return `${start - 1}-${String(start).slice(-2)}`;
}

/** Merge firm injection + editable values for rendering. */
export function mergeAgreementValues(editable: PlaceholderValues): PlaceholderValues {
  return { ...editable, ...getFirmInjectionValues() };
}

/** Strip firm + system keys — only persist admin-editable placeholder values. */
export function stripFirmPlaceholderValues(values: PlaceholderValues): PlaceholderValues {
  return stripSystemPlaceholderValues(stripFirmOnlyValues(values));
}

function stripFirmOnlyValues(values: PlaceholderValues): PlaceholderValues {
  const out: PlaceholderValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (!isFirmLockedPlaceholder(k)) out[k] = v;
  }
  return out;
}

/** Default editable values for a new agreement (firm profile applied at render). */
export function buildDefaultPlaceholderValues(
  fields: PlaceholderFieldConfig[],
  client: ClientContext,
  extras?: PlaceholderValues
): PlaceholderValues {
  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const values: PlaceholderValues = { ...ACCEPTANCE_DEFAULTS };

  for (const field of fields) {
    if (isNonEditablePlaceholder(field.key)) continue;
    if (field.defaultValue !== undefined && field.defaultValue !== "") {
      values[field.key] = field.defaultValue;
    }
  }

  values.CLIENT_NAME = client.name;
  values.CLIENT_EMAIL = client.email;
  values.CLIENT_PHONE = client.phone?.trim() || "—";
  values.CLIENT_PAN = client.pan?.trim() || "—";
  values.CLIENT_SALUTATION = client.name.split(" ")[0] || "Sir/Madam";
  values.CLIENT_ADDRESS = values.CLIENT_ADDRESS || "As per records provided to the Firm";

  if (!values.ASSESSMENT_YEAR) values.ASSESSMENT_YEAR = "2025-26";
  if (!values.FINANCIAL_YEAR && values.ASSESSMENT_YEAR) {
    values.FINANCIAL_YEAR = deriveFinancialYear(values.ASSESSMENT_YEAR);
  }
  if (!values.ENGAGEMENT_DATE) values.ENGAGEMENT_DATE = today;
  if (!values.AGREEMENT_DATE) values.AGREEMENT_DATE = today;

  const isGstForm = fields.some((f) => f.key === "SCOPE_OF_ENGAGEMENT");
  if (isGstForm) {
    if (!values.CONTACT_PERSON_NAME) values.CONTACT_PERSON_NAME = client.name;
    if (!values.BUSINESS_NAME) values.BUSINESS_NAME = client.name;
    if (!values.SCOPE_OF_ENGAGEMENT) values.SCOPE_OF_ENGAGEMENT = GST_DEFAULT_SCOPE_OF_ENGAGEMENT;
    if (!values.SCOPE_EXCLUSIONS) values.SCOPE_EXCLUSIONS = GST_DEFAULT_SCOPE_EXCLUSIONS;
    if (!values.FEES_AND_EXPENSES) values.FEES_AND_EXPENSES = buildGstDefaultFeesAndExpenses();
    const monthIdx = new Date().getMonth();
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    if (!values.ENGAGEMENT_START_MONTH) values.ENGAGEMENT_START_MONTH = months[monthIdx] ?? "April";
    if (!values.ENGAGEMENT_START_YEAR) values.ENGAGEMENT_START_YEAR = String(new Date().getFullYear());
  }

  return stripFirmPlaceholderValues({ ...values, ...extras });
}

/** Render agreement — firm profile and system placeholders injected; not overridable from UI. */
export function renderAgreement(
  templateBody: string,
  editableValues: PlaceholderValues,
  systemContext?: SystemPlaceholderContext
): string {
  const values = mergeAgreementValues({
    ...editableValues,
    ...buildSystemPlaceholderValues(systemContext),
  });
  let out = templateBody;
  const keys = extractPlaceholderKeys(templateBody);
  for (const key of keys) {
    const val = values[key]?.trim() ?? "";
    out = out.replaceAll(`{{${key}}}`, val || "—");
  }
  return out.replace(/\{\{[A-Z][A-Z0-9_]*\}\}/g, "—");
}

export function validateRequiredFields(
  fields: PlaceholderFieldConfig[],
  values: PlaceholderValues
): string | null {
  for (const field of fields) {
    if (isNonEditablePlaceholder(field.key)) continue;
    const val = values[field.key]?.trim() ?? "";
    if (field.required && !val) {
      return `${field.label} is required.`;
    }
    if (field.inputType === "email" && val) {
      const emailErr = validateEngagementEmail(val);
      if (emailErr) return `${field.label}: ${emailErr}`;
    }
  }
  return null;
}

/** Normalize stored values; drop firm keys so forms stay editable-only. */
export function normalizePlaceholderValues(raw: unknown): PlaceholderValues | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const out: PlaceholderValues = {};
  for (const [k, v] of Object.entries(o)) {
    if (typeof v !== "string") continue;
    const key = k.includes("_") && k === k.toUpperCase() ? k : camelToSnake(k).toUpperCase();
    if (!isNonEditablePlaceholder(key)) out[key] = v;
  }
  return Object.keys(out).length ? out : null;
}

function camelToSnake(s: string): string {
  return s.replace(/([A-Z])/g, "_$1").replace(/^_/, "");
}

export function templateToRecord(row: {
  id: string;
  templateName: string;
  templateType: string;
  templateVersion: number;
  templateBody: string;
  placeholders: unknown;
  isActive: boolean;
}): AgreementTemplateRecord {
  const stored = Array.isArray(row.placeholders)
    ? (row.placeholders as PlaceholderFieldConfig[])
    : null;
  const fields = buildPlaceholderFields(row.templateBody, stored);
  return {
    id: row.id,
    templateName: row.templateName,
    templateType: row.templateType as AgreementTemplateRecord["templateType"],
    templateVersion: row.templateVersion,
    templateBody: row.templateBody,
    placeholders: fields,
    isActive: row.isActive,
  };
}

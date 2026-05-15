export type AgreementTemplateType =
  | "ITR_ENGAGEMENT"
  | "GST_ENGAGEMENT"
  | "BOOKKEEPING"
  | "ROC"
  | "CUSTOM";

export type PlaceholderSectionKey =
  | "firm"
  | "client"
  | "engagement"
  | "fees"
  | "authority"
  | "acceptance"
  | "other";

export const PLACEHOLDER_SECTION_LABELS: Record<PlaceholderSectionKey, string> = {
  firm: "Firm Details",
  client: "Client Details",
  engagement: "Engagement Details",
  fees: "Fees & Billing",
  authority: "Authority & Legal",
  acceptance: "Acceptance Details",
  other: "Other Details",
};

export const PLACEHOLDER_SECTION_ORDER: PlaceholderSectionKey[] = [
  "firm",
  "client",
  "engagement",
  "fees",
  "authority",
  "acceptance",
  "other",
];

export type PlaceholderInputType = "text" | "textarea" | "email" | "tel" | "date" | "select";

export type PlaceholderFieldConfig = {
  key: string;
  label: string;
  section: PlaceholderSectionKey;
  inputType: PlaceholderInputType;
  required: boolean;
  defaultValue?: string;
  dropdownOptions?: string[];
};

export type PlaceholderValues = Record<string, string>;

export type AgreementTemplateRecord = {
  id: string;
  templateName: string;
  templateType: AgreementTemplateType;
  templateVersion: number;
  templateBody: string;
  placeholders: PlaceholderFieldConfig[];
  isActive: boolean;
};

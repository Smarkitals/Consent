export const DROPDOWN_OPTIONS = {
  FINANCIAL_YEAR: ["2023-24", "2024-25", "2025-26", "2026-27"],
  ASSESSMENT_YEAR: ["2023-24", "2024-25", "2025-26", "2026-27"],
  TAX_REGIME: ["Old Regime", "New Regime"],
  ITR_TYPE: [
    "ITR-1 (Sahaj)",
    "ITR-2",
    "ITR-3",
    "ITR-4 (Sugam)",
    "ITR-5",
    "ITR-6",
    "ITR-7",
  ],
  CLIENT_CATEGORY: ["Individual", "HUF", "Firm", "Company", "Trust", "Other"],
  GST_APPLICABILITY: [
    "Not applicable",
    "Composition scheme",
    "Regular — monthly",
    "Regular — quarterly",
  ],
  MODE_OF_ACCEPTANCE: [
    "Secure Digital Consent Portal with OTP verification",
    "Email confirmation",
    "Physical signature",
  ],
  JURISDICTION_CITY: ["Ghaziabad", "New Delhi", "Noida", "Gurugram", "Mumbai", "Bengaluru"],
  PLACE: ["Ghaziabad", "New Delhi", "Noida", "Gurugram"],
  FY_END_YEAR: ["2023", "2024", "2025", "2026", "2027"],
} as const;

export type DropdownOptionKey = keyof typeof DROPDOWN_OPTIONS;

/** Default acceptance fields (firm identity is fixed in firm-profile.ts). */
export const ACCEPTANCE_DEFAULTS = {
  JURISDICTION_CITY: "Ghaziabad",
  MODE_OF_ACCEPTANCE: "Secure Digital Consent Portal with OTP verification",
  PLACE: "Ghaziabad",
} as const;

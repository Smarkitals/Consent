/**
 * Universal firm identity — fixed for all agreement types (ITR, GST, bookkeeping, ROC, custom).
 * Not editable in admin UI; injected at render time.
 */

export const FIRM_NAME = "Smarkitals Strategist LLP";
export const FIRM_LEGAL_DESCRIPTION = "a Limited Liability Partnership registered in India";
export const FIRM_ADDRESS =
  "A908 Royal Garden, Shalimar City, Ghaziabad, Uttar Pradesh - 201005";
export const FIRM_EMAIL = "consent@smarkitals.in";
export const FIRM_CONTACT_NUMBER = "+91-9773946072";
export const FIRM_LLPIN = "ACC-0464";
export const AUTHORIZED_SIGNATORY_NAME = "Sanket Kulshrestha";
export const AUTHORIZED_SIGNATORY_DESIGNATION = "Managing Partner";

/** Full firm identity paragraph inserted into every agreement template. */
export const FIRM_IDENTITY_PARAGRAPH = `This Engagement Letter ("Letter") is issued by ${FIRM_NAME}, ${FIRM_LEGAL_DESCRIPTION} ("Firm", "we", "us"), having its office at ${FIRM_ADDRESS}, Email: ${FIRM_EMAIL}, Contact: ${FIRM_CONTACT_NUMBER}, LLPIN: ${FIRM_LLPIN}.`;

/** Placeholder token replaced with {@link FIRM_IDENTITY_PARAGRAPH} at render time. */
export const FIRM_IDENTITY_BLOCK_KEY = "FIRM_IDENTITY_BLOCK";

/**
 * Values auto-injected into every rendered agreement (overrides any stored values).
 */
export function getFirmInjectionValues(): Record<string, string> {
  return {
    [FIRM_IDENTITY_BLOCK_KEY]: FIRM_IDENTITY_PARAGRAPH,
    FIRM_NAME,
    FIRM_LEGAL_DESCRIPTION,
    FIRM_ADDRESS,
    FIRM_ADDRESS_LINE_1: "A908 Royal Garden",
    FIRM_ADDRESS_LINE_2: "Shalimar City, Ghaziabad, Uttar Pradesh - 201005",
    FIRM_EMAIL,
    FIRM_CONTACT_NUMBER,
    FIRM_LLPIN,
    FIRM_REGISTRATION_DETAILS: `LLPIN: ${FIRM_LLPIN}`,
    AUTHORIZED_SIGNATORY_NAME,
    AUTHORIZED_SIGNATORY_DESIGNATION,
  };
}

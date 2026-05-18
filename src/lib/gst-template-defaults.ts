/** Default GST clause text — editable on engagement creation before send. */

export const GST_DEFAULT_SCOPE_OF_ENGAGEMENT = `- Preparation and filing of applicable GST returns including GSTR-1 and GSTR-3B.
- Annual Return GSTR-9 only if specifically agreed.
- GST liability computation based on records provided by the client/management.
- Basic reconciliation support based on data shared by management.
- Periodic compliance reminders.
- Coordination relating to OTP/e-verification and filing procedures.
- Assistance in rectification of basic filing errors directly connected with returns filed under this engagement.`;

export const GST_DEFAULT_SCOPE_EXCLUSIONS = `- GST registration/amendment/cancellation services.
- GST litigation or representation.
- Drafting replies to notices/show cause notices.
- Departmental assessments, investigations, or audits.
- Internal audits or forensic reviews.
- Accounting/bookkeeping services.
- E-way bill operations.
- Invoice verification on sample or transaction basis.
- Certification services.
- Advisory on tax structuring or litigation strategy.
- Physical verification of records or stock.`;

export function buildGstDefaultFeesAndExpenses(): string {
  return `- Professional Fees: ₹ {{PROFESSIONAL_FEES}}
- Applicable GST: {{GST_APPLICABILITY}}
- Out-of-pocket Expenses: {{OUT_OF_POCKET_EXPENSES}}
- Payment Terms: {{PAYMENT_TERMS}}`;
}

export const GST_ENGAGEMENT_START_MONTHS = [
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
] as const;

export const GST_ENGAGEMENT_START_YEARS = ["2025", "2026", "2027", "2028", "2029", "2030"] as const;

export const GST_CONSTITUTION_OPTIONS = [
  "Proprietorship",
  "Partnership Firm",
  "LLP",
  "Private Limited Company",
  "Public Limited Company",
  "HUF",
  "Trust",
  "Society",
  "AOP/BOI",
  "Other",
] as const;

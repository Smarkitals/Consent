/** Mandatory client declarations before OTP — order is fixed for consent UX. */
export const MANDATORY_DECLARATIONS = [
  {
    key: "deductions_confirmed",
    text: "I confirm that all deductions/exemptions claimed by me are based on information provided by me.",
  },
  {
    key: "documents_responsibility",
    text: "I confirm that I am responsible for maintaining supporting documents.",
  },
  {
    key: "disallowance_risk",
    text: "I understand that if any deduction is disallowed, tax, interest, penalty, or prosecution risk shall be borne by me.",
  },
  {
    key: "risks_explained",
    text: "I confirm that the consultant has explained all the risks.",
  },
  {
    key: "authorize_filing",
    text: "I authorize filing based on my confirmation and declarations.",
  },
] as const;

export type MandatoryDeclarationKey = (typeof MANDATORY_DECLARATIONS)[number]["key"];

export function allDeclarationsAccepted(
  records: { declarationKey: string; accepted: boolean }[]
): boolean {
  return MANDATORY_DECLARATIONS.every((d) =>
    records.some((r) => r.declarationKey === d.key && r.accepted)
  );
}

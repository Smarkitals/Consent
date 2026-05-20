import type { Prisma } from "@prisma/client";

export type DeclarationSetKind = "ITR" | "GST";

const ITR_DECLARATIONS = [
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

const GST_DECLARATIONS = [
  {
    key: "gst_info_confirmed",
    text: "I confirm that GST returns shall be filed based on information, books, records, invoices, and explanations provided by me/us.",
  },
  {
    key: "gst_responsibility",
    text: "I confirm that responsibility for correctness of outward supplies, ITC claims, tax liability, and disclosures shall remain with me/us.",
  },
  {
    key: "gst_demand_risk",
    text: "I understand that any demand, interest, penalty, ITC reversal, litigation, or adverse consequence arising from incorrect/incomplete information shall be borne by me/us.",
  },
  {
    key: "gst_risks_explained",
    text: "I confirm that the consultant has explained the scope, limitations, and risks of GST compliance filing.",
  },
  {
    key: "gst_authorize_filing",
    text: "I authorize filing based on my/our confirmation and declarations.",
  },
] as const;

export function getDeclarationsForKind(kind: DeclarationSetKind) {
  return kind === "GST" ? [...GST_DECLARATIONS] : [...ITR_DECLARATIONS];
}

/** @deprecated Use getDeclarationsForKind — defaults to ITR set. */
export const MANDATORY_DECLARATIONS = ITR_DECLARATIONS;

export type MandatoryDeclarationKey =
  | (typeof ITR_DECLARATIONS)[number]["key"]
  | (typeof GST_DECLARATIONS)[number]["key"];

export function resolveDeclarationKind(input: {
  engagementKind?: string | null;
  templateType?: string | null;
}): DeclarationSetKind {
  if (input.engagementKind === "GST" || input.templateType === "GST_ENGAGEMENT") return "GST";
  return "ITR";
}

export function allDeclarationsAccepted(
  records: { declarationKey: string; accepted: boolean }[],
  kind: DeclarationSetKind = "ITR"
): boolean {
  const set = getDeclarationsForKind(kind);
  return set.every((d) => records.some((r) => r.declarationKey === d.key && r.accepted));
}

/** Persists all mandatory declarations as accepted when OTP verification completes (single transaction). */
export async function upsertMandatoryDeclarationsForOtpVerification(
  tx: Prisma.TransactionClient,
  params: {
    engagementId: string;
    clientId: string;
    kind: DeclarationSetKind;
    acceptedAt: Date;
    ipAddress: string | null;
    userAgent: string | null;
  }
) {
  const { engagementId, clientId, kind, acceptedAt, ipAddress, userAgent } = params;
  const declarations = getDeclarationsForKind(kind);

  for (const decl of declarations) {
    await tx.mandatoryDeclarationAcceptance.upsert({
      where: {
        engagementId_declarationKey: {
          engagementId,
          declarationKey: decl.key,
        },
      },
      create: {
        engagementId,
        clientId,
        declarationKey: decl.key,
        declarationText: decl.text,
        accepted: true,
        acceptedAt,
        ipAddress: ipAddress ?? undefined,
        userAgent: userAgent ?? undefined,
      },
      update: {
        accepted: true,
        acceptedAt,
        declarationText: decl.text,
        ipAddress: ipAddress ?? undefined,
        userAgent: userAgent ?? undefined,
      },
    });
  }
}

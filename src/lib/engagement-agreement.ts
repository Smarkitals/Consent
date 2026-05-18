import type { AgreementTemplateType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTemplateById } from "@/lib/agreement-template/db";
import {
  normalizePlaceholderValues,
  renderAgreement,
  stripFirmPlaceholderValues,
} from "@/lib/agreement-template/engine";
import type { PlaceholderValues } from "@/lib/agreement-template/types";
import { templateTypeForKind, type EngagementKind } from "@/lib/engagement-types";

export function formatAcceptanceDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function resolveEngagementKind(input: {
  engagementKind?: string | null;
  storedTemplateType?: AgreementTemplateType | null;
  agreementTemplateType?: AgreementTemplateType | null;
}): EngagementKind {
  if (input.engagementKind === "GST") return "GST";
  if (input.engagementKind === "ITR") return "ITR";
  const t = input.storedTemplateType ?? input.agreementTemplateType;
  return t === "GST_ENGAGEMENT" ? "GST" : "ITR";
}

/** Re-render agreement after OTP with acceptance date stamped. */
export async function finalizeEngagementAgreementOnAcceptance(
  engagementId: string,
  acceptanceDate: Date
): Promise<{ rendered: string; values: PlaceholderValues } | null> {
  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { agreementTemplate: true },
  });
  if (!engagement?.agreementTemplateId) return null;

  const template = await getTemplateById(engagement.agreementTemplateId);
  if (!template) return null;

  const stored =
    normalizePlaceholderValues(engagement.placeholderValues) ??
    normalizePlaceholderValues(engagement.templatePlaceholders) ??
    {};

  const acceptanceStr = formatAcceptanceDate(acceptanceDate);
  const values: PlaceholderValues = stripFirmPlaceholderValues({
    ...stored,
    ACCEPTANCE_DATE: acceptanceStr,
    TEMPLATE_VERSION: String(template.templateVersion),
  });

  const rendered = renderAgreement(template.templateBody, values);

  await prisma.itrEngagement.update({
    where: { id: engagementId },
    data: {
      acceptanceDate,
      placeholderValues: values,
      templatePlaceholders: values,
      renderedEngagementLetter: rendered,
      engagementLetterText: rendered,
    },
  });

  return { rendered, values };
}

export function expectedTemplateTypeForKind(kind: EngagementKind): AgreementTemplateType {
  return templateTypeForKind(kind);
}

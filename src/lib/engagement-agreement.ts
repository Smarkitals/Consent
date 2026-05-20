import type { AgreementTemplateType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getTemplateById } from "@/lib/agreement-template/db";
import {
  normalizePlaceholderValues,
  renderAgreement,
  stripFirmPlaceholderValues,
} from "@/lib/agreement-template/engine";
import { buildSystemPlaceholderValues } from "@/lib/agreement-template/system-placeholders";
import type { PlaceholderValues } from "@/lib/agreement-template/types";
import { parseApprovalCertificateIp } from "@/lib/agreement-execution-appendix";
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

/** Re-render agreement after OTP with acceptance date stamped from OTP verification time. */
export async function finalizeEngagementAgreementOnAcceptance(
  engagementId: string,
  otpVerifiedAt: Date,
  ipAddress?: string | null
): Promise<{ rendered: string; values: PlaceholderValues } | null> {
  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { agreementTemplate: true, client: { select: { clientCode: true } } },
  });
  if (!engagement?.agreementTemplateId) return null;

  const template = await getTemplateById(engagement.agreementTemplateId);
  if (!template) return null;

  const stored =
    normalizePlaceholderValues(engagement.placeholderValues) ??
    normalizePlaceholderValues(engagement.templatePlaceholders) ??
    {};

  const editable = stripFirmPlaceholderValues(stored);
  const ip =
    ipAddress?.trim() ||
    parseApprovalCertificateIp(engagement.approvalCertificateData) ||
    null;

  const rendered = renderAgreement(template.templateBody, editable, {
    engagementCode: engagement.engagementCode,
    clientCode: engagement.client.clientCode,
    acceptanceDate: otpVerifiedAt,
    otpVerifiedAt,
    ipAddress: ip,
    signed: true,
  });

  const persisted = stripFirmPlaceholderValues({
    ...editable,
    TEMPLATE_VERSION: String(template.templateVersion),
  });

  await prisma.itrEngagement.update({
    where: { id: engagementId },
    data: {
      acceptanceDate: otpVerifiedAt,
      placeholderValues: persisted,
      templatePlaceholders: persisted,
      renderedEngagementLetter: rendered,
      engagementLetterText: rendered,
    },
  });

  return {
    rendered,
    values: {
      ...persisted,
      ...buildSystemPlaceholderValues({
        engagementCode: engagement.engagementCode,
        clientCode: engagement.client.clientCode,
        acceptanceDate: otpVerifiedAt,
        otpVerifiedAt,
        ipAddress: ip,
        signed: true,
      }),
    },
  };
}

export function expectedTemplateTypeForKind(kind: EngagementKind): AgreementTemplateType {
  return templateTypeForKind(kind);
}

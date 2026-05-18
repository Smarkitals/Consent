import type { AgreementTemplateType } from "@prisma/client";
import { resolveEngagementKind } from "@/lib/engagement-agreement";

export function isConsentPublishReady(engagement: {
  renderedEngagementLetter: string | null;
  engagementKind?: string | null;
  storedTemplateType?: AgreementTemplateType | null;
  agreementTemplate?: { templateType: AgreementTemplateType } | null;
  filingSummary?: unknown | null;
}): { ready: boolean; requiresFilingSummary: boolean } {
  const hasLetter = Boolean(engagement.renderedEngagementLetter?.trim());
  const kind = resolveEngagementKind({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
  });
  const requiresFilingSummary = kind === "ITR";
  const ready = hasLetter && (requiresFilingSummary ? Boolean(engagement.filingSummary) : true);
  return { ready, requiresFilingSummary };
}

import type { AgreementTemplateType } from "@prisma/client";
import { normalizePlaceholderValues } from "@/lib/agreement-template/engine";
import { resolveEngagementKind } from "@/lib/engagement-agreement";
import { engagementTypeLabel, type EngagementKind } from "@/lib/engagement-types";

export type EngagementMetaSource = {
  engagementKind?: string | null;
  storedTemplateType?: AgreementTemplateType | null;
  agreementTemplateType?: AgreementTemplateType | null;
  assessmentYear?: string | null;
  financialYear?: string | null;
  fyEndYear?: string | null;
  engagementStartMonth?: string | null;
  engagementStartYear?: string | null;
  placeholderValues?: unknown;
};

export function engagementMetaFrom(source: EngagementMetaSource): EngagementMetaSource {
  return source;
}

export function resolveEngagementKindFromMeta(source: EngagementMetaSource): EngagementKind {
  return resolveEngagementKind({
    engagementKind: source.engagementKind,
    storedTemplateType: source.storedTemplateType,
    agreementTemplateType: source.agreementTemplateType,
  });
}

function resolveFyEndYear(source: EngagementMetaSource): string {
  const placeholders = normalizePlaceholderValues(source.placeholderValues);
  return source.fyEndYear?.trim() || placeholders?.FY_END_YEAR?.trim() || "—";
}

/** Approval page section heading — always neutral. */
export function getEngagementDisplayTitle(): string {
  return "Engagement letter";
}

/** Full engagement letter name for PDFs and document references. */
export function getEngagementLetterDocumentTitle(source: EngagementMetaSource): string {
  const kind = resolveEngagementKindFromMeta(source);
  return kind === "GST"
    ? "GST Compliance & Return Filing Engagement Letter"
    : "Income Tax Return Filing Engagement Letter";
}

/** Approval page subheading (includes read-in-full instruction). */
export function getEngagementDisplaySubtitle(source: EngagementMetaSource): string {
  const docTitle = getEngagementLetterDocumentTitle(source);
  const kind = resolveEngagementKindFromMeta(source);

  if (kind === "GST") {
    const fyEnd = resolveFyEndYear(source);
    return `${docTitle} — FY ending 31 March ${fyEnd}. Please read in full before continuing.`;
  }

  const ay = source.assessmentYear?.trim() || "—";
  const fy = source.financialYear?.trim();
  const fyPart = fy ? ` (FY ${fy})` : "";
  return `${docTitle} — Assessment Year ${ay}${fyPart}. Please read in full before continuing.`;
}

/** Service type label, e.g. "Income Tax Return Filing" or "GST Compliance & Return Filing". */
export function getEngagementShortLabel(source: EngagementMetaSource): string {
  return engagementTypeLabel(resolveEngagementKindFromMeta(source));
}

/** Period line for badges and metadata, e.g. "Assessment Year 2025-26" or "FY ending 31 March 2026". */
export function getEngagementPeriodLabel(source: EngagementMetaSource): string {
  const kind = resolveEngagementKindFromMeta(source);
  if (kind === "GST") {
    return `FY ending 31 March ${resolveFyEndYear(source)}`;
  }
  const ay = source.assessmentYear?.trim();
  return ay ? `Assessment Year ${ay}` : "Assessment Year —";
}

/** Consent email engagement period (GST includes start month/year when available). */
export function getEngagementEmailPeriod(source: EngagementMetaSource): string {
  const kind = resolveEngagementKindFromMeta(source);
  if (kind === "GST") {
    const placeholders = normalizePlaceholderValues(source.placeholderValues);
    const month =
      source.engagementStartMonth?.trim() || placeholders?.ENGAGEMENT_START_MONTH?.trim() || "";
    const year =
      source.engagementStartYear?.trim() || placeholders?.ENGAGEMENT_START_YEAR?.trim() || "";
    const fyEnd = resolveFyEndYear(source);
    if (month && year && fyEnd !== "—") {
      return `From ${month} ${year} to FY ending 31 March ${fyEnd}`;
    }
    if (fyEnd !== "—") return `FY ending 31 March ${fyEnd}`;
    return getEngagementPeriodLabel(source);
  }
  return getEngagementPeriodLabel(source);
}

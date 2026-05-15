/**
 * @deprecated Use @/lib/agreement-template/* and @/lib/firm-profile — backward-compatible re-exports.
 */
export {
  buildDefaultPlaceholderValues as defaultEngagementPlaceholders,
  normalizePlaceholderValues as placeholdersFromJson,
  renderAgreement as renderEngagementLetter,
  deriveFinancialYear,
} from "@/lib/agreement-template/engine";

export { getFirmInjectionValues as DEFAULT_FIRM_PLACEHOLDERS } from "@/lib/firm-profile";
export { ITR_ENGAGEMENT_TEMPLATE_BODY as UNIVERSAL_ITR_ENGAGEMENT_LETTER_TEMPLATE } from "@/lib/agreement-template/seed-bodies";

import { renderAgreement } from "@/lib/agreement-template/engine";
import { ITR_ENGAGEMENT_TEMPLATE_BODY } from "@/lib/agreement-template/seed-bodies";
import type { PlaceholderValues } from "@/lib/agreement-template/types";

export type ItrTemplatePlaceholders = PlaceholderValues;

export function renderUniversalEngagementLetter(placeholders: PlaceholderValues): string {
  return renderAgreement(ITR_ENGAGEMENT_TEMPLATE_BODY, placeholders);
}

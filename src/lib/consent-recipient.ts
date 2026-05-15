import { normalizeEngagementEmail, validateEngagementEmail } from "@/lib/validation/email";
import { normalizePlaceholderValues } from "@/lib/agreement-template/engine";

export type ConsentRecipientSource = {
  consentEmail: string | null;
  placeholderValues: unknown;
  client: { email: string };
};

/** Resolve and validate the email used for consent communications. */
export function resolveConsentRecipient(
  engagement: ConsentRecipientSource
): { email: string } | { error: string } {
  const placeholders = normalizePlaceholderValues(engagement.placeholderValues);
  const fromPlaceholder = placeholders?.CLIENT_EMAIL?.trim();
  const raw =
    engagement.consentEmail?.trim() ||
    fromPlaceholder ||
    engagement.client.email?.trim() ||
    "";

  const validationError = validateEngagementEmail(raw);
  if (validationError) return { error: validationError };

  return { email: normalizeEngagementEmail(raw) };
}

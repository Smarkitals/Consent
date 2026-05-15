import { FIRM_IDENTITY_BLOCK_KEY } from "@/lib/firm-profile";

const FIRM_KEY_PATTERNS = [/^FIRM_/, /^AUTHORIZED_SIGNATORY_/];

/** Placeholders resolved from firm profile — never shown as editable form fields. */
export function isFirmLockedPlaceholder(key: string): boolean {
  if (key === FIRM_IDENTITY_BLOCK_KEY) return true;
  return FIRM_KEY_PATTERNS.some((p) => p.test(key));
}

export function filterEditablePlaceholderKeys(keys: string[]): string[] {
  return keys.filter((k) => !isFirmLockedPlaceholder(k));
}

import { AGREEMENT_ACCEPTANCE_MODE } from "@/lib/agreement-execution-appendix";
import { formatAcceptanceDateTime } from "@/lib/agreement-execution-appendix";
import type { PlaceholderValues } from "./types";

/** Shown in unsigned agreements and live preview before OTP verification. */
export const PENDING_ACCEPTANCE_DATE_LABEL = "Pending client OTP acceptance";

/** Never shown as editable admin form fields — injected at render time. */
export const SYSTEM_GENERATED_PLACEHOLDER_KEYS = [
  "ACCEPTANCE_DATE",
  "MODE_OF_ACCEPTANCE",
  "ENGAGEMENT_ID",
  "CLIENT_ID",
  "OTP_VERIFIED_AT",
  "IP_ADDRESS",
] as const;

export type SystemGeneratedPlaceholderKey = (typeof SYSTEM_GENERATED_PLACEHOLDER_KEYS)[number];

export function isSystemGeneratedPlaceholder(key: string): key is SystemGeneratedPlaceholderKey {
  return (SYSTEM_GENERATED_PLACEHOLDER_KEYS as readonly string[]).includes(key);
}

export function stripSystemPlaceholderValues(values: PlaceholderValues): PlaceholderValues {
  const out: PlaceholderValues = {};
  for (const [k, v] of Object.entries(values)) {
    if (!isSystemGeneratedPlaceholder(k)) out[k] = v;
  }
  return out;
}

export type SystemPlaceholderContext = {
  engagementCode?: string | null;
  clientCode?: string | null;
  acceptanceDate?: Date | null;
  otpVerifiedAt?: Date | null;
  ipAddress?: string | null;
  /** When true, stamp OTP-verified date/time; otherwise pending label. */
  signed?: boolean;
};

export function buildSystemPlaceholderValues(ctx: SystemPlaceholderContext = {}): PlaceholderValues {
  const signed = ctx.signed ?? Boolean(ctx.acceptanceDate ?? ctx.otpVerifiedAt);
  const verifiedAt = ctx.otpVerifiedAt ?? ctx.acceptanceDate ?? null;

  return {
    ACCEPTANCE_DATE:
      signed && verifiedAt
        ? formatAcceptanceDateTime(verifiedAt)
        : PENDING_ACCEPTANCE_DATE_LABEL,
    MODE_OF_ACCEPTANCE: AGREEMENT_ACCEPTANCE_MODE,
    ENGAGEMENT_ID: ctx.engagementCode?.trim() || "—",
    CLIENT_ID: ctx.clientCode?.trim() || "—",
    OTP_VERIFIED_AT: signed && verifiedAt ? formatAcceptanceDateTime(verifiedAt) : "—",
    IP_ADDRESS: signed ? ctx.ipAddress?.trim() || "—" : "—",
  };
}

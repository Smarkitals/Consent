/** Canonical audit event types (append-only log). */
export const AuditEventType = {
  CLIENT_CREATED: "CLIENT_CREATED",
  CLIENT_UPDATED: "CLIENT_UPDATED",
  CLIENT_ARCHIVED: "CLIENT_ARCHIVED",
  ENGAGEMENT_CREATED: "ENGAGEMENT_CREATED",
  ENGAGEMENT_SENT: "ENGAGEMENT_SENT",
  CONSENT_REQUEST_PUBLISHED: "CONSENT_REQUEST_PUBLISHED",
  CONSENT_EMAIL_SENT: "CONSENT_EMAIL_SENT",
  CONSENT_EMAIL_RESENT: "CONSENT_EMAIL_RESENT",
  APPROVAL_LINK_OPENED: "APPROVAL_LINK_OPENED",
  CLIENT_DECLARATION_ACCEPTED: "CLIENT_DECLARATION_ACCEPTED",
  CLIENT_EMAIL_OTP_SENT: "CLIENT_EMAIL_OTP_SENT",
  CLIENT_EMAIL_OTP_RESENT: "CLIENT_EMAIL_OTP_RESENT",
  CLIENT_EMAIL_OTP_VERIFIED: "CLIENT_EMAIL_OTP_VERIFIED",
  CLIENT_EMAIL_OTP_FAILED: "CLIENT_EMAIL_OTP_FAILED",
  CLIENT_EMAIL_OTP_MAX_ATTEMPTS: "CLIENT_EMAIL_OTP_MAX_ATTEMPTS",
  ENGAGEMENT_APPROVED: "ENGAGEMENT_APPROVED",
  PDF_DOWNLOADED: "PDF_DOWNLOADED",
  ENGAGEMENT_REVOKED: "ENGAGEMENT_REVOKED",
  ENGAGEMENT_SUPERSEDED: "ENGAGEMENT_SUPERSEDED",
  USER_LOGIN: "USER_LOGIN",
} as const;

export type AuditEventTypeValue = (typeof AuditEventType)[keyof typeof AuditEventType];

/** Legacy action codes still present in historical rows. */
export const LEGACY_AUDIT_EVENT_ALIASES: Record<string, AuditEventTypeValue | string> = {
  STATUS_SENT_FOR_CONSENT: AuditEventType.ENGAGEMENT_SENT,
  CLIENT_CONSENT_LINK_OPENED: AuditEventType.APPROVAL_LINK_OPENED,
  CLIENT_APPROVAL_COMPLETED: AuditEventType.ENGAGEMENT_APPROVED,
};

export function normalizeEventType(raw: string): string {
  return LEGACY_AUDIT_EVENT_ALIASES[raw] ?? raw;
}

/** Filter dropdown options (production evidence categories). */
export const AUDIT_EVENT_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All event types" },
  { value: AuditEventType.CLIENT_CREATED, label: "Client created" },
  { value: AuditEventType.CLIENT_UPDATED, label: "Client updated" },
  { value: AuditEventType.ENGAGEMENT_CREATED, label: "Engagement created" },
  { value: AuditEventType.ENGAGEMENT_SENT, label: "Engagement sent" },
  { value: AuditEventType.CONSENT_EMAIL_SENT, label: "Consent email sent" },
  { value: AuditEventType.APPROVAL_LINK_OPENED, label: "Approval link opened" },
  { value: AuditEventType.CLIENT_DECLARATION_ACCEPTED, label: "Declaration accepted" },
  { value: AuditEventType.CLIENT_EMAIL_OTP_SENT, label: "OTP sent" },
  { value: AuditEventType.CLIENT_EMAIL_OTP_VERIFIED, label: "OTP verified" },
  { value: AuditEventType.ENGAGEMENT_APPROVED, label: "Engagement approved" },
  { value: "PDF_DOWNLOADED", label: "PDF downloaded" },
  { value: AuditEventType.ENGAGEMENT_REVOKED, label: "Engagement revoked" },
  { value: AuditEventType.ENGAGEMENT_SUPERSEDED, label: "Engagement superseded" },
  { value: AuditEventType.USER_LOGIN, label: "User login" },
  { value: AuditEventType.CLIENT_EMAIL_OTP_FAILED, label: "Failed OTP attempt" },
];

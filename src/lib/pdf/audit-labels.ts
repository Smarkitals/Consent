/** Human-readable labels for audit trail PDF export. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  ENGAGEMENT_CREATED: "Engagement created",
  ENGAGEMENT_UPDATED: "Engagement updated",
  CONSENT_REQUEST_PUBLISHED: "Consent link published",
  CONSENT_EMAIL_SENT: "Consent email sent",
  CONSENT_EMAIL_RESENT: "Consent email resent",
  CONSENT_EMAIL_FAILED: "Consent email failed",
  CONSENT_EMAIL_TEST_MODE: "Consent email (test mode)",
  CLIENT_CONSENT_LINK_OPENED: "Client opened consent link",
  CLIENT_DECLARATION_ACCEPTED: "Mandatory declaration accepted",
  CLIENT_EMAIL_OTP_SENT: "OTP verification code sent",
  CLIENT_EMAIL_OTP_TEST_MODE: "OTP generated (test mode)",
  CLIENT_EMAIL_OTP_SEND_FAILED: "OTP send failed",
  CLIENT_EMAIL_OTP_FAILED: "OTP verification failed",
  CLIENT_APPROVAL_COMPLETED: "Agreement approved (OTP verified)",
  PDF_GENERATED_AGREEMENT: "Signed agreement PDF generated",
  PDF_GENERATED_ACKNOWLEDGEMENT: "Consent certificate PDF generated",
  PDF_GENERATED_DECLARATIONS: "Declaration acceptance PDF generated",
  PDF_GENERATED_AUDIT_TRAIL: "Audit trail PDF generated",
  PDF_DOWNLOADED_AGREEMENT: "Signed agreement PDF downloaded",
  PDF_DOWNLOADED_ACKNOWLEDGEMENT: "Consent certificate PDF downloaded",
  PDF_DOWNLOADED_DECLARATIONS: "Declaration acceptance PDF downloaded",
  PDF_DOWNLOADED_AUDIT_TRAIL: "Audit trail PDF downloaded",
};

export function labelAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action.replace(/_/g, " ").toLowerCase();
}

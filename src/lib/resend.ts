import { Resend } from "resend";
import {
  renderConsentEmailTemplate,
  type ConsentEmailTemplateData,
} from "@/lib/email/templates/consent-email";
import { getSiteUrl } from "@/lib/site-url";

/** Verified sender for client consent invitations. */
export const CONSENT_EMAIL_FROM = "Smarkitals Consent <consent@smarkitals.in>";

export const RESEND_MISSING_WARNING =
  "Resend API key missing. Email was not sent.";

export type SendConsentEmailParams = {
  to: string;
  clientName: string;
  serviceName: string;
  financialYear: string;
  taxRegime: string;
  consentLink: string;
  employeeName: string;
  employeeDesignation: string;
  employeeEmail?: string;
  employeePhone?: string;
  variant?: "ITR" | "GST";
  engagementPeriod?: string;
};

export type SendConsentEmailResult =
  | { ok: true; testMode: true; reason: string }
  | { ok: true; testMode: false; messageId: string }
  | { ok: false; error: string };

type EmailLogEvent =
  | { status: "test_mode"; to: string; serviceName: string; reason: string }
  | { status: "sent"; to: string; serviceName: string; messageId: string }
  | { status: "failed"; to: string; serviceName: string; error: string };

function logConsentEmailStatus(event: EmailLogEvent) {
  const payload = {
    channel: "resend",
    type: "consent_email",
    at: new Date().toISOString(),
    ...event,
  };

  if (event.status === "failed") {
    // eslint-disable-next-line no-console
    console.error("[consent-email]", payload);
    return;
  }

  // eslint-disable-next-line no-console
  console.info("[consent-email]", payload);
}

function toTemplateData(params: SendConsentEmailParams): ConsentEmailTemplateData {
  const variant = params.variant ?? "ITR";
  return {
    variant,
    logoUrl: `${getSiteUrl()}/logo.png`,
    clientName: params.clientName,
    serviceName: params.serviceName,
    financialYear: params.financialYear,
    regime: params.taxRegime,
    engagementPeriod: params.engagementPeriod ?? params.financialYear,
    consentLink: params.consentLink,
    employeeName: params.employeeName,
    employeeDesignation: params.employeeDesignation,
    employeeEmail: params.employeeEmail ?? "consent@smarkitals.in",
    employeePhone: params.employeePhone ?? "+91-9773946072",
    currentYear: String(new Date().getFullYear()),
  };
}

let resendClient: Resend | null | undefined;

function getResendClient(): Resend | null {
  if (resendClient !== undefined) return resendClient;

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    resendClient = null;
    return null;
  }

  resendClient = new Resend(apiKey);
  return resendClient;
}

/**
 * Sends a client consent invitation via Resend.
 * When RESEND_API_KEY is missing, logs rendered HTML and returns testMode (does not throw).
 */
export async function sendConsentEmail(params: SendConsentEmailParams): Promise<SendConsentEmailResult> {
  const to = params.to.trim();
  const serviceName = params.serviceName.trim() || "Professional services";

  if (!to) {
    const error = "Recipient email is required.";
    logConsentEmailStatus({ status: "failed", to, serviceName, error });
    return { ok: false, error };
  }

  const templateData = toTemplateData(params);
  const { subject, html, text } = renderConsentEmailTemplate(templateData);

  const client = getResendClient();
  if (!client) {
    const reason = RESEND_MISSING_WARNING;
    logConsentEmailStatus({ status: "test_mode", to, serviceName, reason });
    // eslint-disable-next-line no-console
    console.warn("[consent-email] RESEND_API_KEY missing — rendered HTML preview:\n", html);
    return { ok: true, testMode: true, reason };
  }

  try {
    const { data, error } = await client.emails.send({
      from: CONSENT_EMAIL_FROM,
      to: [to],
      subject,
      html,
      text,
    });

    if (error) {
      const message = error.message || "Resend rejected the email.";
      logConsentEmailStatus({ status: "failed", to, serviceName, error: message });
      return { ok: false, error: message };
    }

    const messageId = data?.id ?? "unknown";
    logConsentEmailStatus({ status: "sent", to, serviceName, messageId });
    return { ok: true, testMode: false, messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error sending email.";
    logConsentEmailStatus({ status: "failed", to, serviceName, error: message });
    return { ok: false, error: message };
  }
}

export { renderConsentEmailTemplate, type ConsentEmailTemplateData };

/** @internal Reset cached client (tests). */
export function resetResendClientForTests() {
  resendClient = undefined;
}

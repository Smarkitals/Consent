import { Resend } from "resend";
import { CONSENT_EMAIL_FROM } from "@/lib/resend";
import { renderOtpEmailTemplate } from "@/lib/email/templates/otp-email";
import { OTP_EXPIRY_MINUTES } from "../constants";
import type { OtpDeliveryProvider, OtpSendPayload, OtpSendResult } from "../types";

let resendClient: Resend | null | undefined;

function getResendClient(): Resend | null {
  if (resendClient !== undefined) return resendClient;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  resendClient = apiKey ? new Resend(apiKey) : null;
  return resendClient;
}

export const emailOtpProvider: OtpDeliveryProvider = {
  channel: "email",

  async send(payload: OtpSendPayload): Promise<OtpSendResult> {
    const to = payload.recipient.trim();
    if (!to) return { ok: false, error: "Recipient email is required." };

    const { subject, html, text } = renderOtpEmailTemplate({
      clientName: payload.clientName,
      otpCode: payload.code,
      expiryMinutes: OTP_EXPIRY_MINUTES,
    });

    const client = getResendClient();
    if (!client) {
      if (process.env.NODE_ENV === "development") {
        // eslint-disable-next-line no-console
        console.warn("[email-otp] RESEND_API_KEY missing — test mode. Code:", payload.code, "to:", to);
      }
      return {
        ok: true,
        testMode: true,
        reason: "RESEND_API_KEY is not configured. Email was not sent.",
      };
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
        return { ok: false, error: error.message || "Resend rejected the OTP email." };
      }

      return { ok: true, testMode: false, messageId: data?.id };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send OTP email.";
      return { ok: false, error: message };
    }
  },
};

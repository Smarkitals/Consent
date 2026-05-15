import { sendConsentEmail, type SendConsentEmailParams, type SendConsentEmailResult } from "@/lib/resend";

export type ConsentInviteEmailParams = SendConsentEmailParams & { to: string };

export type ConsentEmailSendResult = SendConsentEmailResult;

/** Sends the engagement consent invite via Resend. */
export async function sendEngagementConsentInvite(
  params: ConsentInviteEmailParams
): Promise<ConsentEmailSendResult> {
  return sendConsentEmail(params);
}

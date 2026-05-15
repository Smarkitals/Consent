import type { OtpDeliveryChannel, OtpDeliveryProvider, OtpSendPayload, OtpSendResult } from "./types";
import { emailOtpProvider } from "./providers/email";

const providers: Partial<Record<OtpDeliveryChannel, OtpDeliveryProvider>> = {
  email: emailOtpProvider,
};

/** Dispatch OTP via the configured channel (Phase 1: email only). */
export async function deliverOtp(
  channel: OtpDeliveryChannel,
  payload: OtpSendPayload
): Promise<OtpSendResult> {
  const provider = providers[channel];
  if (!provider) {
    return { ok: false, error: `OTP channel "${channel}" is not enabled.` };
  }
  return provider.send(payload);
}

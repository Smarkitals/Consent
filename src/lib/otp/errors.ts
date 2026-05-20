/** Machine-readable OTP errors for client UI and logging. */
export type OtpErrorCode =
  | "OTP_EXPIRED"
  | "OTP_INVALID"
  | "OTP_MAX_ATTEMPTS"
  | "OTP_SERVICE_UNAVAILABLE"
  | "OTP_COOLDOWN"
  | "OTP_RATE_LIMITED"
  | "OTP_LINK_INVALID"
  | "OTP_NOT_SENT"
  | "OTP_IN_FLIGHT"
  | "OTP_ALREADY_APPROVED"
  | "OTP_INVALID_FORMAT";

export const OTP_ERROR_MESSAGES: Record<OtpErrorCode, string> = {
  OTP_EXPIRED: "This verification code has expired. Request a new code.",
  OTP_INVALID: "The code you entered is incorrect. Check your email and try again.",
  OTP_MAX_ATTEMPTS: "Too many incorrect attempts. Request a new verification code.",
  OTP_SERVICE_UNAVAILABLE:
    "We could not send a verification code right now. Please try again in a few minutes.",
  OTP_COOLDOWN: "Please wait before requesting another code.",
  OTP_RATE_LIMITED: "Too many verification requests. Please try again later.",
  OTP_LINK_INVALID: "This consent link is invalid or has expired.",
  OTP_NOT_SENT: "Request a verification code first.",
  OTP_IN_FLIGHT: "A code is already being sent. Please wait a moment.",
  OTP_ALREADY_APPROVED: "This engagement is already approved.",
  OTP_INVALID_FORMAT: "Enter the 6-digit verification code from your email.",
};

export function otpFailure(
  code: OtpErrorCode,
  overrides?: { error?: string; retryAfterSeconds?: number }
) {
  return {
    ok: false as const,
    code,
    error: overrides?.error ?? OTP_ERROR_MESSAGES[code],
    ...(overrides?.retryAfterSeconds != null
      ? { retryAfterSeconds: overrides.retryAfterSeconds }
      : {}),
  };
}

export function otpServiceFailure(message?: string) {
  return otpFailure("OTP_SERVICE_UNAVAILABLE", {
    error: message?.trim() || OTP_ERROR_MESSAGES.OTP_SERVICE_UNAVAILABLE,
  });
}

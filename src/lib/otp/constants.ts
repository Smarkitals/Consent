/** OTP validity window. */
export const OTP_EXPIRY_MINUTES = 10;

/** Maximum verification attempts per issued code. */
export const OTP_MAX_ATTEMPTS = 5;

/** Minimum seconds between resend requests. */
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export const OTP_LENGTH = 6;

/** Duplicate-send guard: block a second send while one is in flight. */
export const OTP_SEND_IN_FLIGHT_MS = 15_000;

/** Hourly send caps (production abuse protection). */
export const OTP_RATE_SEND_PER_ENGAGEMENT_HOUR = 8;
export const OTP_RATE_SEND_PER_EMAIL_HOUR = 12;
export const OTP_RATE_SEND_PER_IP_HOUR = 25;

/** Hourly verify attempt cap per IP (counts logs with attempts or verified). */
export const OTP_RATE_VERIFY_PER_IP_HOUR = 50;

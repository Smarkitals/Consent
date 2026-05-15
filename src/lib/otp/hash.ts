import { createHash, timingSafeEqual } from "crypto";

function otpPepper(): string {
  return (
    process.env.OTP_PEPPER?.trim() ||
    process.env.CONSENT_INVITE_SECRET?.trim() ||
    "dev-otp-pepper-change-in-production"
  );
}

/** Store only the hash — never persist the plain OTP. */
export function hashOtp(otp: string, engagementId: string): string {
  const normalized = otp.replace(/\D/g, "").trim();
  return createHash("sha256")
    .update(`${otpPepper()}:${engagementId}:${normalized}`, "utf8")
    .digest("hex");
}

export function verifyOtpHash(otp: string, engagementId: string, storedHash: string): boolean {
  const computed = hashOtp(otp, engagementId);
  try {
    const a = Buffer.from(computed, "hex");
    const b = Buffer.from(storedHash, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

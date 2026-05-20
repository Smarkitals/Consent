import { EmailOtpLogStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  OTP_RATE_SEND_PER_EMAIL_HOUR,
  OTP_RATE_SEND_PER_ENGAGEMENT_HOUR,
  OTP_RATE_SEND_PER_IP_HOUR,
  OTP_RATE_VERIFY_PER_IP_HOUR,
} from "@/lib/otp/constants";
import { otpFailure } from "@/lib/otp/errors";

const WINDOW_MS = 60 * 60 * 1000;

function windowStart(): Date {
  return new Date(Date.now() - WINDOW_MS);
}

/** Rate limits OTP send by engagement, recipient email, and client IP. */
export async function assertOtpSendRateLimits(params: {
  engagementId: string;
  clientEmail: string;
  ipAddress: string | null;
}) {
  const since = windowStart();
  const email = params.clientEmail.trim().toLowerCase();
  const ip = params.ipAddress?.trim() || null;

  const [perEngagement, perEmail, perIp] = await Promise.all([
    prisma.emailOtpLog.count({
      where: { engagementId: params.engagementId, createdAt: { gte: since } },
    }),
    prisma.emailOtpLog.count({
      where: { clientEmail: email, createdAt: { gte: since } },
    }),
    ip
      ? prisma.emailOtpLog.count({
          where: { ipAddress: ip, sentAt: { gte: since } },
        })
      : Promise.resolve(0),
  ]);

  if (perEngagement >= OTP_RATE_SEND_PER_ENGAGEMENT_HOUR) {
    return otpFailure("OTP_RATE_LIMITED", {
      error: "Too many verification codes requested for this engagement. Try again later.",
    });
  }
  if (perEmail >= OTP_RATE_SEND_PER_EMAIL_HOUR) {
    return otpFailure("OTP_RATE_LIMITED", {
      error: "Too many verification codes requested for this email address. Try again later.",
    });
  }
  if (ip && perIp >= OTP_RATE_SEND_PER_IP_HOUR) {
    return otpFailure("OTP_RATE_LIMITED", {
      error: "Too many verification requests from your network. Try again later.",
    });
  }

  return { ok: true as const };
}

/** Rate limits verify attempts by client IP (failed + successful tries). */
export async function assertOtpVerifyRateLimit(ipAddress: string | null) {
  const ip = ipAddress?.trim();
  if (!ip) return { ok: true as const };

  const since = windowStart();
  const verifyEvents = await prisma.emailOtpLog.count({
    where: {
      ipAddress: ip,
      updatedAt: { gte: since },
      OR: [
        { attemptCount: { gt: 0 } },
        { status: EmailOtpLogStatus.VERIFIED },
      ],
    },
  });

  if (verifyEvents >= OTP_RATE_VERIFY_PER_IP_HOUR) {
    return otpFailure("OTP_RATE_LIMITED", {
      error: "Too many verification attempts from your network. Try again later.",
    });
  }

  return { ok: true as const };
}

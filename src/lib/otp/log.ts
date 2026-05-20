import { EmailOtpLogStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { OTP_RESEND_COOLDOWN_SECONDS, OTP_SEND_IN_FLIGHT_MS } from "@/lib/otp/constants";

export function cooldownRemainingSeconds(sentAt: Date | null): number {
  if (!sentAt) return 0;
  const elapsed = (Date.now() - sentAt.getTime()) / 1000;
  const remaining = OTP_RESEND_COOLDOWN_SECONDS - elapsed;
  return remaining > 0 ? Math.ceil(remaining) : 0;
}

export async function expireOpenOtpLogs(engagementId: string) {
  await prisma.emailOtpLog.updateMany({
    where: {
      engagementId,
      status: EmailOtpLogStatus.SENT,
      expiresAt: { gt: new Date() },
    },
    data: { status: EmailOtpLogStatus.EXPIRED },
  });
}

/** Latest active code awaiting verification. */
export async function findActiveOtpLog(engagementId: string) {
  return prisma.emailOtpLog.findFirst({
    where: {
      engagementId,
      status: EmailOtpLogStatus.SENT,
    },
    orderBy: { sentAt: "desc" },
  });
}

export async function countPriorOtpSends(engagementId: string): Promise<number> {
  return prisma.emailOtpLog.count({
    where: {
      engagementId,
      sentAt: { not: null },
    },
  });
}

/** Prevents double-submit creating duplicate emails. */
export async function hasInflightOtpSend(engagementId: string): Promise<boolean> {
  const row = await prisma.emailOtpLog.findFirst({
    where: {
      engagementId,
      status: EmailOtpLogStatus.CREATED,
      createdAt: { gte: new Date(Date.now() - OTP_SEND_IN_FLIGHT_MS) },
    },
    select: { id: true },
  });
  return Boolean(row);
}

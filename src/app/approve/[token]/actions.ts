"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import {
  ApprovalStatus,
  EmailOtpLogStatus,
  EngagementStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { hashApprovalToken } from "@/lib/token-hash";
import { resolveConsentRecipient } from "@/lib/consent-recipient";
import {
  allDeclarationsAccepted,
  getDeclarationsForKind,
  resolveDeclarationKind,
} from "@/lib/mandatory-declarations";
import { finalizeEngagementAgreementOnAcceptance } from "@/lib/engagement-agreement";
import { generateSixDigitOtp } from "@/lib/otp/generate";
import { hashOtp, verifyOtpHash } from "@/lib/otp/hash";
import {
  OTP_EXPIRY_MINUTES,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
} from "@/lib/otp/constants";
import { deliverOtp } from "@/lib/otp/delivery";
import { maskEmail } from "@/lib/otp/mask-email";
import {
  resolveFinancialYear,
  resolveServiceName,
  resolveTaxRegime,
} from "@/lib/consent-email-payload";

async function uniqueVerificationCode(): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = randomBytes(6).toString("hex").toUpperCase().slice(0, 12);
    const clash = await prisma.itrEngagement.findUnique({
      where: { publicVerificationCode: code },
      select: { id: true },
    });
    if (!clash) return code;
  }
  throw new Error("Unable to generate verification code");
}

function ctxFromHeaders() {
  const h = headers();
  return {
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null,
    userAgent: h.get("user-agent"),
  };
}

async function findValidToken(rawToken: string) {
  const tokenHash = hashApprovalToken(rawToken);
  const token = await prisma.approvalToken.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: {
      engagement: {
        include: {
          client: true,
          filingSummary: true,
          declarationAcceptances: true,
          agreementTemplate: { select: { templateName: true, templateType: true } },
        },
      },
    },
  });
  return token;
}

async function requireAllDeclarations(engagementId: string) {
  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: {
      engagementKind: true,
      agreementTemplate: { select: { templateType: true } },
    },
  });
  if (!engagement) return false;
  const kind = resolveDeclarationKind({
    engagementKind: engagement.engagementKind,
    templateType: engagement.agreementTemplate?.templateType,
  });
  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId },
    select: { declarationKey: true, accepted: true },
  });
  return allDeclarationsAccepted(records, kind);
}

async function expireOpenOtpLogs(engagementId: string) {
  await prisma.emailOtpLog.updateMany({
    where: {
      engagementId,
      status: EmailOtpLogStatus.SENT,
      expiresAt: { gt: new Date() },
    },
    data: { status: EmailOtpLogStatus.EXPIRED },
  });
}

function cooldownRemainingSeconds(sentAt: Date | null): number {
  if (!sentAt) return 0;
  const elapsed = (Date.now() - sentAt.getTime()) / 1000;
  const remaining = OTP_RESEND_COOLDOWN_SECONDS - elapsed;
  return remaining > 0 ? Math.ceil(remaining) : 0;
}

/** Send a 6-digit verification code to the client's email (Phase 1). */
export async function requestClientOtpAction(rawToken: string) {
  const ctx = ctxFromHeaders();
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  const declarationsOk = await requireAllDeclarations(token.engagementId);
  if (!declarationsOk) {
    return {
      ok: false as const,
      error: "Please accept all mandatory declarations before requesting a verification code.",
    };
  }

  const recipient = resolveConsentRecipient(token.engagement);
  if ("error" in recipient) {
    return { ok: false as const, error: recipient.error };
  }

  const latestSent = await prisma.emailOtpLog.findFirst({
    where: {
      engagementId: token.engagementId,
      status: EmailOtpLogStatus.SENT,
    },
    orderBy: { sentAt: "desc" },
  });

  const cooldown = cooldownRemainingSeconds(latestSent?.sentAt ?? null);
  if (cooldown > 0) {
    return {
      ok: false as const,
      error: `Please wait ${cooldown} seconds before requesting another code.`,
      retryAfterSeconds: cooldown,
    };
  }

  const plainOtp = generateSixDigitOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
  const otpHash = hashOtp(plainOtp, token.engagementId);
  const now = new Date();

  await expireOpenOtpLogs(token.engagementId);

  const log = await prisma.emailOtpLog.create({
    data: {
      engagementId: token.engagementId,
      approvalTokenId: token.id,
      clientEmail: recipient.email,
      otpHash,
      status: EmailOtpLogStatus.CREATED,
      expiresAt,
      ipAddress: ctx.ipAddress ?? undefined,
      userAgent: ctx.userAgent ?? undefined,
    },
  });

  const sendResult = await deliverOtp("email", {
    engagementId: token.engagementId,
    recipient: recipient.email,
    clientName: token.engagement.client.name,
    code: plainOtp,
    expiresAt,
  });

  if (!sendResult.ok) {
    await prisma.emailOtpLog.update({
      where: { id: log.id },
      data: { status: EmailOtpLogStatus.FAILED },
    });
    await writeAuditLog(
      {
        entityType: "EmailOtpLog",
        entityId: log.id,
        action: "CLIENT_EMAIL_OTP_SEND_FAILED",
        details: { engagementId: token.engagementId, error: sendResult.error },
      },
      { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
    );
    revalidatePath(`/approve/${rawToken}`);
    return { ok: false as const, error: sendResult.error };
  }

  await prisma.emailOtpLog.update({
    where: { id: log.id },
    data: {
      status: EmailOtpLogStatus.SENT,
      sentAt: now,
    },
  });

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: token.engagementId,
      action: sendResult.testMode ? "CLIENT_EMAIL_OTP_TEST_MODE" : "CLIENT_EMAIL_OTP_SENT",
      details: {
        emailOtpLogId: log.id,
        clientEmail: recipient.email,
        documentVersion: token.engagement.documentVersion,
        testMode: sendResult.testMode,
      },
    },
    { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
  );

  revalidatePath(`/approve/${rawToken}`);

  const masked = maskEmail(recipient.email);
  if (sendResult.testMode) {
    return {
      ok: true as const,
      message: `Verification code generated (test mode — email not sent). Check server logs in development. Code expires in ${OTP_EXPIRY_MINUTES} minutes.`,
      maskedEmail: masked,
      testMode: true as const,
      warning: sendResult.reason,
    };
  }

  return {
    ok: true as const,
    message: `Verification code sent to ${masked}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    maskedEmail: masked,
    testMode: false as const,
  };
}

export async function verifyClientOtpAction(rawToken: string, otp: string) {
  const ctx = ctxFromHeaders();
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  const declarationsOk = await requireAllDeclarations(token.engagementId);
  if (!declarationsOk) {
    return {
      ok: false as const,
      error: "All mandatory declarations must be accepted before verifying the code.",
    };
  }

  const normalizedOtp = otp.replace(/\D/g, "").trim();
  if (normalizedOtp.length !== 6) {
    return { ok: false as const, error: "Enter the 6-digit verification code from your email." };
  }

  const latest = await prisma.emailOtpLog.findFirst({
    where: {
      engagementId: token.engagementId,
      status: EmailOtpLogStatus.SENT,
    },
    orderBy: { sentAt: "desc" },
  });

  if (!latest) {
    return { ok: false as const, error: "Request a verification code first." };
  }

  const now = new Date();

  if (latest.expiresAt <= now) {
    await prisma.emailOtpLog.update({
      where: { id: latest.id },
      data: { status: EmailOtpLogStatus.EXPIRED },
    });
    return { ok: false as const, error: "This code has expired. Request a new verification code." };
  }

  if (latest.attemptCount >= OTP_MAX_ATTEMPTS) {
    await prisma.emailOtpLog.update({
      where: { id: latest.id },
      data: { status: EmailOtpLogStatus.FAILED },
    });
    return {
      ok: false as const,
      error: "Maximum verification attempts exceeded. Request a new code.",
    };
  }

  const nextAttempts = latest.attemptCount + 1;

  if (!verifyOtpHash(normalizedOtp, token.engagementId, latest.otpHash)) {
    const exhausted = nextAttempts >= OTP_MAX_ATTEMPTS;
    await prisma.emailOtpLog.update({
      where: { id: latest.id },
      data: {
        attemptCount: nextAttempts,
        status: exhausted ? EmailOtpLogStatus.FAILED : EmailOtpLogStatus.SENT,
      },
    });
    await writeAuditLog(
      {
        entityType: "ItrEngagement",
        entityId: token.engagementId,
        action: "CLIENT_EMAIL_OTP_FAILED",
        details: { emailOtpLogId: latest.id, attemptCount: nextAttempts },
      },
      { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
    );
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return {
      ok: false as const,
      error: exhausted
        ? "Maximum verification attempts exceeded. Request a new code."
        : `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
    };
  }

  const verificationCode = await uniqueVerificationCode();
  const approvedAt = new Date();
  const declarationRecords = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
  });

  const recipient = resolveConsentRecipient(token.engagement);
  const clientEmail = "error" in recipient ? token.engagement.client.email : recipient.email;
  const eng = token.engagement;

  const certificateData = {
    approvedAt: approvedAt.toISOString(),
    verificationCode,
    engagementId: token.engagementId,
    engagementCode: eng.engagementCode,
    clientId: eng.clientId,
    clientCode: eng.client.clientCode,
    clientName: eng.client.name,
    clientPan: eng.client.pan,
    assessmentYear: eng.assessmentYear,
    financialYear: resolveFinancialYear(eng as Parameters<typeof resolveFinancialYear>[0]),
    taxRegime: resolveTaxRegime(eng as Parameters<typeof resolveTaxRegime>[0]),
    serviceName: resolveServiceName(eng as Parameters<typeof resolveServiceName>[0]),
    itrType: eng.itrType,
    documentVersion: eng.documentVersion,
    templateVersion: eng.templateVersion,
    otpChannel: "email" as const,
    maskedEmail: maskEmail(clientEmail),
    otpVerifiedAt: approvedAt.toISOString(),
    consentRecordedAt: approvedAt.toISOString(),
    approvalIpAddress: ctx.ipAddress,
    approvalUserAgent: ctx.userAgent,
    declarations: declarationRecords.map((d) => ({
      key: d.declarationKey,
      text: d.declarationText,
      accepted: d.accepted,
      acceptedAt: d.acceptedAt?.toISOString() ?? null,
    })),
    mandatoryDeclarationCount: getDeclarationsForKind(
      resolveDeclarationKind({
        engagementKind: eng.engagementKind,
        templateType: eng.agreementTemplate?.templateType,
      })
    ).length,
    emailOtpLogId: latest.id,
  };

  await prisma.$transaction(async (tx) => {
    await tx.emailOtpLog.update({
      where: { id: latest.id },
      data: {
        status: EmailOtpLogStatus.VERIFIED,
        verifiedAt: approvedAt,
        attemptCount: nextAttempts,
      },
    });
    await tx.approvalToken.update({
      where: { id: token.id },
      data: { usedAt: approvedAt, inviteCipherText: null },
    });
    await tx.itrEngagement.update({
      where: { id: token.engagementId },
      data: {
        approvalStatus: ApprovalStatus.APPROVED,
        approvalLocked: true,
        approvedAt,
        approvedDocumentVersion: token.engagement.documentVersion,
        status: EngagementStatus.APPROVED,
        publicVerificationCode: verificationCode,
        approvalCertificateData: certificateData,
      },
    });
  });

  await finalizeEngagementAgreementOnAcceptance(token.engagementId, approvedAt);

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: token.engagementId,
      action: "CLIENT_APPROVAL_COMPLETED",
      details: {
        emailOtpLogId: latest.id,
        otpChannel: "email",
        documentVersion: token.engagement.documentVersion,
        publicVerificationCode: verificationCode,
        templateVersion: token.engagement.templateVersion,
      },
    },
    { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
  );

  revalidatePath(`/approve/${rawToken}`);
  return {
    ok: true as const,
    verificationCode,
    approvedAt: approvedAt.toISOString(),
    approvedDocumentVersion: token.engagement.documentVersion,
  };
}

"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { ApprovalStatus, EmailOtpLogStatus } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { hashApprovalToken } from "@/lib/token-hash";
import { resolveConsentRecipient } from "@/lib/consent-recipient";
import {
  getDeclarationsForKind,
  resolveDeclarationKind,
  upsertMandatoryDeclarationsForOtpVerification,
} from "@/lib/mandatory-declarations";
import { finalizeEngagementAgreementOnAcceptance } from "@/lib/engagement-agreement";
import { generateSixDigitOtp } from "@/lib/otp/generate";
import { hashOtp, verifyOtpHash } from "@/lib/otp/hash";
import { OTP_EXPIRY_MINUTES, OTP_MAX_ATTEMPTS } from "@/lib/otp/constants";
import { deliverOtp } from "@/lib/otp/delivery";
import { maskEmail } from "@/lib/otp/mask-email";
import { otpFailure, otpServiceFailure } from "@/lib/otp/errors";
import { assertOtpSendRateLimits, assertOtpVerifyRateLimit } from "@/lib/otp/rate-limit";
import {
  cooldownRemainingSeconds,
  countPriorOtpSends,
  expireOpenOtpLogs,
  findActiveOtpLog,
  hasInflightOtpSend,
} from "@/lib/otp/log";
import {
  resolveFinancialYear,
  resolveServiceName,
  resolveTaxRegime,
} from "@/lib/consent-email-payload";
import { AuditEventType } from "@/lib/audit-events";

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
  if (
    !token ||
    token.engagement.status === EngagementStatus.REVOKED ||
    token.engagement.status === EngagementStatus.SUPERSEDED ||
    token.engagement.status === EngagementStatus.EXPIRED
  ) {
    return null;
  }
  return token;
}

async function auditOtp(
  eventType: string,
  engagementId: string,
  clientId: string,
  details: Record<string, unknown>,
  ctx: { ipAddress: string | null; userAgent: string | null },
  emailOtpLogId?: string
) {
  await writeAuditLog(
    {
      eventType,
      entityType: "ItrEngagement",
      entityId: engagementId,
      clientId,
      engagementId,
      metadata: { ...details, ...(emailOtpLogId ? { emailOtpLogId } : {}) },
    },
    { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
  );
}

/** Send a 6-digit verification code to the client's email (ITR and GST). */
export async function requestClientOtpAction(rawToken: string) {
  const ctx = ctxFromHeaders();
  const token = await findValidToken(rawToken);
  if (!token) return otpFailure("OTP_LINK_INVALID");
  if (token.engagement.approvalLocked) {
    return otpFailure("OTP_ALREADY_APPROVED");
  }

  const recipient = resolveConsentRecipient(token.engagement);
  if ("error" in recipient) {
    return otpServiceFailure(recipient.error);
  }

  if (await hasInflightOtpSend(token.engagementId)) {
    return otpFailure("OTP_IN_FLIGHT");
  }

  const latestSent = await findActiveOtpLog(token.engagementId);
  const cooldown = cooldownRemainingSeconds(latestSent?.sentAt ?? null);
  if (cooldown > 0) {
    return otpFailure("OTP_COOLDOWN", {
      error: `Please wait ${cooldown} seconds before requesting another code.`,
      retryAfterSeconds: cooldown,
    });
  }

  const rate = await assertOtpSendRateLimits({
    engagementId: token.engagementId,
    clientEmail: recipient.email,
    ipAddress: ctx.ipAddress,
  });
  if (!rate.ok) return rate;

  const priorSends = await countPriorOtpSends(token.engagementId);
  const isResend = priorSends > 0;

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

  let sendResult: Awaited<ReturnType<typeof deliverOtp>>;
  try {
    sendResult = await deliverOtp("email", {
      engagementId: token.engagementId,
      recipient: recipient.email,
      clientName: token.engagement.client.name,
      code: plainOtp,
      expiresAt,
    });
  } catch {
    sendResult = { ok: false, error: "OTP delivery failed unexpectedly." };
  }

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
    return otpServiceFailure(sendResult.error);
  }

  await prisma.emailOtpLog.update({
    where: { id: log.id },
    data: {
      status: EmailOtpLogStatus.SENT,
      sentAt: now,
    },
  });

  const sendAction = sendResult.testMode
    ? "CLIENT_EMAIL_OTP_TEST_MODE"
    : isResend
      ? AuditEventType.CLIENT_EMAIL_OTP_RESENT
      : AuditEventType.CLIENT_EMAIL_OTP_SENT;

  await auditOtp(
    sendAction,
    token.engagementId,
    token.engagement.clientId,
    {
      clientEmail: recipient.email,
      documentVersion: token.engagement.documentVersion,
      testMode: sendResult.testMode ?? false,
      resend: isResend,
      engagementKind: token.engagement.engagementKind,
    },
    ctx,
    log.id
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
      resent: isResend,
    };
  }

  return {
    ok: true as const,
    message: `Verification code sent to ${masked}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
    maskedEmail: masked,
    testMode: false as const,
    resent: isResend,
  };
}

export async function verifyClientOtpAction(rawToken: string, otp: string) {
  const ctx = ctxFromHeaders();
  const token = await findValidToken(rawToken);
  if (!token) return otpFailure("OTP_LINK_INVALID");
  if (token.engagement.approvalLocked) {
    return otpFailure("OTP_ALREADY_APPROVED");
  }

  const verifyRate = await assertOtpVerifyRateLimit(ctx.ipAddress);
  if (!verifyRate.ok) return verifyRate;

  const normalizedOtp = otp.replace(/\D/g, "").trim();
  if (normalizedOtp.length !== 6) {
    return otpFailure("OTP_INVALID_FORMAT");
  }

  const latest = await findActiveOtpLog(token.engagementId);

  if (!latest) {
    return otpFailure("OTP_NOT_SENT");
  }

  if (latest.status === EmailOtpLogStatus.FAILED) {
    return otpFailure("OTP_MAX_ATTEMPTS");
  }

  const now = new Date();

  if (latest.expiresAt <= now) {
    await prisma.emailOtpLog.update({
      where: { id: latest.id },
      data: { status: EmailOtpLogStatus.EXPIRED },
    });
    await auditOtp(
      AuditEventType.CLIENT_EMAIL_OTP_FAILED,
      token.engagementId,
      token.engagement.clientId,
      { reason: "expired", emailOtpLogId: latest.id },
      ctx,
      latest.id
    );
    return otpFailure("OTP_EXPIRED");
  }

  if (latest.attemptCount >= OTP_MAX_ATTEMPTS) {
    await prisma.emailOtpLog.update({
      where: { id: latest.id },
      data: { status: EmailOtpLogStatus.FAILED },
    });
    await auditOtp(
      AuditEventType.CLIENT_EMAIL_OTP_MAX_ATTEMPTS,
      token.engagementId,
      token.engagement.clientId,
      { emailOtpLogId: latest.id, attemptCount: latest.attemptCount },
      ctx,
      latest.id
    );
    return otpFailure("OTP_MAX_ATTEMPTS");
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
    await auditOtp(
      exhausted ? AuditEventType.CLIENT_EMAIL_OTP_MAX_ATTEMPTS : AuditEventType.CLIENT_EMAIL_OTP_FAILED,
      token.engagementId,
      token.engagement.clientId,
      { emailOtpLogId: latest.id, attemptCount: nextAttempts, exhausted },
      ctx,
      latest.id
    );
    if (exhausted) {
      return otpFailure("OTP_MAX_ATTEMPTS");
    }
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return otpFailure("OTP_INVALID", {
      error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
    });
  }

  const verificationCode = await uniqueVerificationCode();
  const approvedAt = new Date();
  const recipient = resolveConsentRecipient(token.engagement);
  const clientEmail = "error" in recipient ? token.engagement.client.email : recipient.email;
  const eng = token.engagement;
  const declarationKind = resolveDeclarationKind({
    engagementKind: eng.engagementKind,
    templateType: eng.agreementTemplate?.templateType,
  });

  await prisma.$transaction(async (tx) => {
    await upsertMandatoryDeclarationsForOtpVerification(tx, {
      engagementId: token.engagementId,
      clientId: eng.clientId,
      kind: declarationKind,
      acceptedAt: approvedAt,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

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

    const declarationRecords = await tx.mandatoryDeclarationAcceptance.findMany({
      where: { engagementId: token.engagementId },
    });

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
      mandatoryDeclarationCount: getDeclarationsForKind(declarationKind).length,
      emailOtpLogId: latest.id,
    };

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

  for (const d of getDeclarationsForKind(declarationKind)) {
    await writeAuditLog(
      {
        eventType: AuditEventType.CLIENT_DECLARATION_ACCEPTED,
        entityType: "ItrEngagement",
        entityId: token.engagementId,
        clientId: eng.clientId,
        engagementId: token.engagementId,
        metadata: { declarationKey: d.key, declarationSet: declarationKind },
      },
      { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
    );
  }

  await finalizeEngagementAgreementOnAcceptance(token.engagementId, approvedAt, ctx.ipAddress);

  await auditOtp(
    AuditEventType.CLIENT_EMAIL_OTP_VERIFIED,
    token.engagementId,
    eng.clientId,
    {
      documentVersion: token.engagement.documentVersion,
      templateVersion: token.engagement.templateVersion,
      engagementKind: eng.engagementKind,
    },
    ctx,
    latest.id
  );

  await auditOtp(
    AuditEventType.ENGAGEMENT_APPROVED,
    token.engagementId,
    eng.clientId,
    {
      otpChannel: "email",
      documentVersion: token.engagement.documentVersion,
      publicVerificationCode: verificationCode,
      templateVersion: token.engagement.templateVersion,
    },
    ctx,
    latest.id
  );

  revalidatePath(`/approve/${rawToken}`);
  return {
    ok: true as const,
    verificationCode,
    approvedAt: approvedAt.toISOString(),
    approvedDocumentVersion: token.engagement.documentVersion,
  };
}

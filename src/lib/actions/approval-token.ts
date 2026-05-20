"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { EngagementStatus, isPendingStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { getSiteUrl } from "@/lib/site-url";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { requireEngagementUnlocked } from "@/lib/engagement-lock";
import { generateApprovalToken, hashApprovalToken } from "@/lib/token-hash";
import { encryptInviteToken, decryptInviteToken } from "@/lib/invite-cipher";
import { ConsentEmailStatus } from "@prisma/client";
import { resolveConsentRecipient } from "@/lib/consent-recipient";
import { isConsentPublishReady } from "@/lib/consent-readiness";
import type { StaffProfile } from "@/lib/auth/admin-session";
import { buildConsentEmailTemplateData } from "@/lib/consent-email-payload";
import { sendEngagementConsentInvite } from "@/lib/email/consent-email-service";
import { RESEND_MISSING_WARNING } from "@/lib/resend";

const TOKEN_TTL_HOURS = 72;

function auditCtx() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip"),
    ua: h.get("user-agent"),
  };
}

async function issueTokenInTx(
  tx: Prisma.TransactionClient,
  engagementId: string
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateApprovalToken();
  const tokenHash = hashApprovalToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000);
  const inviteCipherText = encryptInviteToken(rawToken);

  await tx.approvalToken.updateMany({
    where: { engagementId, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await tx.approvalToken.create({
    data: {
      engagementId,
      tokenHash,
      expiresAt,
      inviteCipherText,
    },
  });

  return { rawToken, expiresAt };
}

async function emailClientLink(
  engagement: Parameters<typeof buildConsentEmailTemplateData>[0],
  url: string,
  staff: StaffProfile
) {
  const recipient = resolveConsentRecipient(engagement);
  if ("error" in recipient) return { ok: false as const, error: recipient.error };

  const templateData = buildConsentEmailTemplateData(engagement, url, staff);

  return sendEngagementConsentInvite({
    to: recipient.email,
    clientName: templateData.clientName,
    serviceName: templateData.serviceName,
    financialYear: templateData.financialYear,
    taxRegime: templateData.regime,
    variant: templateData.variant,
    engagementPeriod: templateData.engagementPeriod,
    consentLink: url,
    employeeName: templateData.employeeName,
    employeeDesignation: templateData.employeeDesignation,
    employeeEmail: templateData.employeeEmail,
    employeePhone: templateData.employeePhone,
  });
}

async function recordConsentEmailResult(
  engagementId: string,
  recipientEmail: string,
  result: Awaited<ReturnType<typeof sendEngagementConsentInvite>>
) {
  const now = new Date();
  if (!result.ok) {
    await prisma.itrEngagement.update({
      where: { id: engagementId },
      data: {
        consentEmail: recipientEmail,
        consentEmailStatus: ConsentEmailStatus.FAILED,
        consentEmailError: result.error.slice(0, 2000),
      },
    });
    return;
  }

  if (result.testMode) {
    await prisma.itrEngagement.update({
      where: { id: engagementId },
      data: {
        consentEmail: recipientEmail,
        consentEmailStatus: ConsentEmailStatus.TEST_MODE,
        consentEmailSentAt: null,
        consentEmailError: RESEND_MISSING_WARNING,
      },
    });
    return;
  }

  await prisma.itrEngagement.update({
    where: { id: engagementId },
    data: {
      consentEmail: recipientEmail,
      consentEmailStatus: ConsentEmailStatus.SENT,
      consentEmailSentAt: now,
      consentEmailError: null,
    },
  });
}

function emailNoticeFromResult(result: Awaited<ReturnType<typeof sendEngagementConsentInvite>>) {
  if (!result.ok) return undefined;
  return result.testMode ? RESEND_MISSING_WARNING : undefined;
}

/** Mark awaiting approval, issue a fresh token, email the client, and return the URL for staff copy. */
export async function publishConsentRequestAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true, filingSummary: true, agreementTemplate: true },
  });
  const publishReady = engagement ? isConsentPublishReady(engagement) : { ready: false, requiresFilingSummary: true };
  if (!engagement || !publishReady.ready) {
    if (!engagement?.renderedEngagementLetter?.trim()) {
      return {
        ok: false as const,
        error: "Rendered engagement letter is required before sending a consent request.",
      };
    }
    if (publishReady.requiresFilingSummary) {
      return { ok: false as const, error: "Filing summary is required before sending a consent request." };
    }
    return { ok: false as const, error: "Engagement is not ready for consent." };
  }

  const ctx = auditCtx();

  const { rawToken, expiresAt } = await prisma.$transaction(async (tx) => {
    await tx.itrEngagement.update({
      where: { id: engagementId },
      data: { status: EngagementStatus.SENT },
    });
    return await issueTokenInTx(tx, engagementId);
  });

  const url = `${getSiteUrl()}/approve/${rawToken}`;
  const recipient = resolveConsentRecipient(engagement);
  if ("error" in recipient) {
    return { ok: false as const, error: recipient.error, url, expiresAt: expiresAt.toISOString() };
  }

  const emailResult = await emailClientLink(engagement, url, user);
  await recordConsentEmailResult(engagementId, recipient.email, emailResult);

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagementId,
      action: "CONSENT_REQUEST_PUBLISHED",
      details: {
        expiresAt: expiresAt.toISOString(),
        emailTestMode: emailResult.ok && emailResult.testMode,
      },
    },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId);

  if (!emailResult.ok) {
    return { ok: false as const, error: emailResult.error, url, expiresAt: expiresAt.toISOString() };
  }

  return {
    ok: true as const,
    url,
    expiresAt: expiresAt.toISOString(),
    emailSkipped: emailResult.ok ? emailResult.testMode : false,
    emailNotice: emailNoticeFromResult(emailResult),
  };
}

function revalidatePaths(engagementId: string) {
  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");
}

/** Rotate token (awaiting engagements), email client, return new URL. */
export async function createApprovalLinkAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true, filingSummary: true, agreementTemplate: true },
  });
  const linkReady = engagement ? isConsentPublishReady(engagement) : { ready: false, requiresFilingSummary: true };
  if (!engagement || !linkReady.ready) {
    if (!engagement?.renderedEngagementLetter?.trim()) {
      return { ok: false as const, error: "Rendered engagement letter is required." };
    }
    if (linkReady.requiresFilingSummary) {
      return { ok: false as const, error: "Complete filing summary before generating a link." };
    }
    return { ok: false as const, error: "Engagement is not ready for a consent link." };
  }
  if (!isPendingStatus(engagement.status)) {
    return {
      ok: false as const,
      error: "Engagement must be in “sent for consent” state (or use “Send consent request” from draft).",
    };
  }

  const ctx = auditCtx();

  const { rawToken, expiresAt } = await prisma.$transaction(async (tx) => await issueTokenInTx(tx, engagementId));

  const url = `${getSiteUrl()}/approve/${rawToken}`;
  const recipient = resolveConsentRecipient(engagement);
  if ("error" in recipient) {
    return { ok: false as const, error: recipient.error, url, expiresAt: expiresAt.toISOString() };
  }

  const emailResult = await emailClientLink(engagement, url, user);
  await recordConsentEmailResult(engagementId, recipient.email, emailResult);

  await writeAuditLog(
    {
      entityType: "ApprovalToken",
      entityId: engagementId,
      action: "APPROVAL_LINK_ROTATED",
      details: { expiresAt: expiresAt.toISOString(), emailOk: emailResult.ok },
    },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId);

  if (!emailResult.ok) {
    return { ok: false as const, error: emailResult.error, url, expiresAt: expiresAt.toISOString() };
  }

  return {
    ok: true as const,
    url,
    expiresAt: expiresAt.toISOString(),
    emailSkipped: emailResult.ok ? emailResult.testMode : false,
    emailNotice: emailNoticeFromResult(emailResult),
  };
}

/** Resend the current active link email without rotating the token. */
export async function resendConsentEmailAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true, agreementTemplate: true },
  });
  if (!engagement) return { ok: false as const, error: "Engagement not found." };

  const token = await prisma.approvalToken.findFirst({
    where: {
      engagementId,
      revokedAt: null,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!token) return { ok: false as const, error: "No active approval link. Publish or regenerate a link first." };

  const raw = decryptInviteToken(token.inviteCipherText);
  if (!raw) {
    return {
      ok: false as const,
      error:
        "This link cannot be resent from storage. Regenerate the link (rotate) once, or set CONSENT_INVITE_SECRET so new links are retained for resend.",
    };
  }

  const url = `${getSiteUrl()}/approve/${raw}`;
  const recipient = resolveConsentRecipient(engagement);
  if ("error" in recipient) return { ok: false as const, error: recipient.error };

  const emailResult = await emailClientLink(engagement, url, user);
  await recordConsentEmailResult(engagementId, recipient.email, emailResult);
  const ctx = auditCtx();

  await writeAuditLog(
    { entityType: "ItrEngagement", entityId: engagementId, action: "CONSENT_EMAIL_RESENT" },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId);

  if (!emailResult.ok) return { ok: false as const, error: emailResult.error };
  return {
    ok: true as const,
    emailSkipped: emailResult.testMode,
    emailNotice: emailNoticeFromResult(emailResult),
  };
}

export async function revokeOpenTokensAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsRevoke);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const ctx = auditCtx();

  await prisma.approvalToken.updateMany({
    where: { engagementId, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await writeAuditLog(
    { entityType: "ApprovalToken", entityId: engagementId, action: "APPROVAL_TOKENS_REVOKED" },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId);
  return { ok: true as const };
}

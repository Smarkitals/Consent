"use server";

import { revalidatePath } from "next/cache";
import { ConsentEmailStatus, type Prisma } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { requireEngagementUnlocked } from "@/lib/engagement-lock";
import { getSiteUrl } from "@/lib/site-url";
import { formatEngagementReference } from "@/lib/engagement-reference";
import { resolveConsentRecipient } from "@/lib/consent-recipient";
import { buildConsentEmailTemplateData } from "@/lib/consent-email-payload";
import { resolveSentByFields } from "@/lib/employee-identity";
import { sendEngagementConsentInvite } from "@/lib/email/consent-email-service";
import { RESEND_MISSING_WARNING } from "@/lib/resend";
import {
  decryptInviteToken,
  encryptInviteToken,
} from "@/lib/invite-cipher";
import { generateApprovalToken, hashApprovalToken } from "@/lib/token-hash";

const TOKEN_TTL_HOURS = 72;

function auditCtx() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip"),
    ua: h.get("user-agent"),
  };
}

function revalidatePaths(engagementId: string, clientId?: string) {
  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");
  if (clientId) revalidatePath(`/admin/clients/${clientId}`);
}

function consentEmailAuditMessage(
  employeeName: string,
  clientEmail: string,
  engagementCode: string
) {
  return `Consent email sent by ${employeeName} to ${clientEmail} for engagement ${engagementCode}.`;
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
    data: { engagementId, tokenHash, expiresAt, inviteCipherText },
  });

  return { rawToken, expiresAt };
}

async function ensureEngagementReference(
  tx: Prisma.TransactionClient,
  engagement: { id: string; assessmentYear: string; engagementReference: string | null }
) {
  if (engagement.engagementReference?.trim()) return engagement.engagementReference;
  const ref = formatEngagementReference(engagement.id, engagement.assessmentYear);
  await tx.itrEngagement.update({
    where: { id: engagement.id },
    data: { engagementReference: ref },
  });
  return ref;
}

async function resolveConsentLink(engagementId: string) {
  const existing = await prisma.approvalToken.findFirst({
    where: {
      engagementId,
      revokedAt: null,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    const raw = decryptInviteToken(existing.inviteCipherText);
    if (raw) {
      return { rawToken: raw, expiresAt: existing.expiresAt };
    }
  }

  return prisma.$transaction(async (tx) => issueTokenInTx(tx, engagementId));
}

/** Issue or reuse an active consent link without sending email. */
export async function ensureEngagementConsentLinkAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true },
  });
  if (!engagement) return { ok: false as const, error: "Engagement not found." };
  if (!engagement.renderedEngagementLetter?.trim()) {
    return {
      ok: false as const,
      error: "Rendered engagement letter is required before generating a consent link.",
    };
  }

  const { rawToken, expiresAt } = await resolveConsentLink(engagementId);
  const ref = await prisma.$transaction(async (tx) => ensureEngagementReference(tx, engagement));
  const url = `${getSiteUrl()}/approve/${rawToken}`;
  const ctx = auditCtx();

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagementId,
      action: "CONSENT_LINK_ENSURED",
      details: { expiresAt: expiresAt.toISOString() },
    },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId);
  return {
    ok: true as const,
    url,
    expiresAt: expiresAt.toISOString(),
    engagementReference: ref,
  };
}

async function sendConsentEmailForEngagement(engagementId: string, action: "send" | "resend") {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true, agreementTemplate: true },
  });
  if (!engagement) return { ok: false as const, error: "Engagement not found." };
  if (!engagement.renderedEngagementLetter?.trim()) {
    return {
      ok: false as const,
      error: "Rendered engagement letter is required before sending consent email.",
    };
  }

  const recipient = resolveConsentRecipient(engagement);
  if ("error" in recipient) return { ok: false as const, error: recipient.error };

  const { rawToken, expiresAt } = await resolveConsentLink(engagementId);
  const url = `${getSiteUrl()}/approve/${rawToken}`;
  const ref = await prisma.$transaction(async (tx) => ensureEngagementReference(tx, engagement));

  const templateData = buildConsentEmailTemplateData(engagement, url, user);
  const sentBy = resolveSentByFields(user);
  const engagementCode = engagement.engagementCode;
  const auditMessage = consentEmailAuditMessage(
    sentBy.sentByName ?? templateData.employeeName,
    recipient.email,
    engagementCode
  );

  const emailResult = await sendEngagementConsentInvite({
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

  const ctx = auditCtx();
  const now = new Date();

  if (!emailResult.ok) {
    await prisma.itrEngagement.update({
      where: { id: engagementId },
      data: {
        consentEmail: recipient.email,
        consentEmailStatus: ConsentEmailStatus.FAILED,
        consentEmailError: emailResult.error.slice(0, 2000),
      },
    });
    await writeAuditLog(
      {
        entityType: "ItrEngagement",
        entityId: engagementId,
        action: action === "resend" ? "CONSENT_EMAIL_RESEND_FAILED" : "CONSENT_EMAIL_FAILED",
        details: { error: emailResult.error },
      },
      { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
    );
    revalidatePaths(engagementId, engagement.clientId);
    return {
      ok: false as const,
      error: emailResult.error,
      url,
      expiresAt: expiresAt.toISOString(),
    };
  }

  if (emailResult.testMode) {
    await prisma.$transaction(async (tx) => {
      await tx.itrEngagement.update({
        where: { id: engagementId },
        data: {
          consentEmail: recipient.email,
          consentEmailStatus: ConsentEmailStatus.TEST_MODE,
          consentEmailSentAt: null,
          consentEmailError: RESEND_MISSING_WARNING,
          engagementReference: ref,
          ...sentBy,
        },
      });
    });

    await writeAuditLog(
      {
        entityType: "ItrEngagement",
        entityId: engagementId,
        action: "CONSENT_EMAIL_TEST_MODE",
        details: { to: recipient.email, message: auditMessage, engagementCode },
      },
      { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
    );

    revalidatePaths(engagementId, engagement.clientId);
    return {
      ok: true as const,
      url,
      expiresAt: expiresAt.toISOString(),
      testMode: true as const,
      warning: RESEND_MISSING_WARNING,
      consentEmailStatus: ConsentEmailStatus.TEST_MODE,
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.itrEngagement.update({
      where: { id: engagementId },
      data: {
        consentEmail: recipient.email,
        consentEmailStatus: ConsentEmailStatus.SENT,
        consentEmailSentAt: now,
        consentEmailError: null,
        engagementReference: ref,
        ...sentBy,
        status:
          engagement.status === EngagementStatus.APPROVED
            ? engagement.status
            : EngagementStatus.SENT,
      },
    });
    if (engagement.client.email !== recipient.email) {
      await tx.client.update({
        where: { id: engagement.clientId },
        data: { email: recipient.email },
      });
    }
  });

  await writeAuditLog(
    {
      eventType: action === "resend" ? "CONSENT_EMAIL_RESENT" : "CONSENT_EMAIL_SENT",
      entityType: "ItrEngagement",
      entityId: engagementId,
      clientId: engagement.clientId,
      engagementId,
      metadata: {
        to: recipient.email,
        messageId: emailResult.messageId,
        expiresAt: expiresAt.toISOString(),
        message: auditMessage,
        engagementCode,
        sentByEmail: sentBy.sentByEmail,
        sentByName: sentBy.sentByName,
      },
      performedByEmail: user.email,
    },
    { userId: user.id, ipAddress: ctx.ip, userAgent: ctx.ua }
  );

  revalidatePaths(engagementId, engagement.clientId);

  return {
    ok: true as const,
    url,
    expiresAt: expiresAt.toISOString(),
    testMode: false as const,
    consentEmailStatus: ConsentEmailStatus.SENT,
  };
}

/** Validate email, ensure /approve/[token] link, render template, send via Resend. */
export async function sendEngagementConsentEmailAction(engagementId: string) {
  return sendConsentEmailForEngagement(engagementId, "send");
}

/** Resend consent email using the active (or newly issued) approval link. */
export async function resendEngagementConsentEmailAction(engagementId: string) {
  return sendConsentEmailForEngagement(engagementId, "resend");
}

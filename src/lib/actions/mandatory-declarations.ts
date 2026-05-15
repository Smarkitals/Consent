"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { hashApprovalToken } from "@/lib/token-hash";
import { MANDATORY_DECLARATIONS, allDeclarationsAccepted } from "@/lib/mandatory-declarations";

function requestMeta() {
  const h = headers();
  return {
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null,
    userAgent: h.get("user-agent"),
  };
}

async function findValidToken(rawToken: string) {
  const tokenHash = hashApprovalToken(rawToken);
  return prisma.approvalToken.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { engagement: { include: { client: true } } },
  });
}

export async function setMandatoryDeclarationAction(
  rawToken: string,
  declarationKey: string,
  accepted: boolean
) {
  const ctx = requestMeta();
  const decl = MANDATORY_DECLARATIONS.find((d) => d.key === declarationKey);
  if (!decl) return { ok: false as const, error: "Unknown declaration." };

  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  await prisma.mandatoryDeclarationAcceptance.upsert({
    where: {
      engagementId_declarationKey: {
        engagementId: token.engagementId,
        declarationKey: decl.key,
      },
    },
    create: {
      engagementId: token.engagementId,
      clientId: token.engagement.clientId,
      declarationKey: decl.key,
      declarationText: decl.text,
      accepted,
      acceptedAt: accepted ? new Date() : null,
      ipAddress: ctx.ipAddress ?? undefined,
      userAgent: ctx.userAgent ?? undefined,
    },
    update: {
      accepted,
      acceptedAt: accepted ? new Date() : null,
      declarationText: decl.text,
      ipAddress: ctx.ipAddress ?? undefined,
      userAgent: ctx.userAgent ?? undefined,
    },
  });

  if (accepted) {
    await writeAuditLog(
      {
        entityType: "ItrEngagement",
        entityId: token.engagementId,
        action: "CLIENT_DECLARATION_ACCEPTED",
        details: { declarationKey: decl.key },
      },
      { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
    );
  }

  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
    select: { declarationKey: true, accepted: true },
  });

  revalidatePath(`/approve/${rawToken}`);
  return {
    ok: true as const,
    allAccepted: allDeclarationsAccepted(records),
  };
}

/** Accept all mandatory declarations in one step — each row stored individually with audit metadata. */
export async function acceptAllMandatoryDeclarationsAction(rawToken: string) {
  const ctx = requestMeta();
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  const now = new Date();

  for (const decl of MANDATORY_DECLARATIONS) {
    const existing = await prisma.mandatoryDeclarationAcceptance.findUnique({
      where: {
        engagementId_declarationKey: {
          engagementId: token.engagementId,
          declarationKey: decl.key,
        },
      },
      select: { accepted: true },
    });

    await prisma.mandatoryDeclarationAcceptance.upsert({
      where: {
        engagementId_declarationKey: {
          engagementId: token.engagementId,
          declarationKey: decl.key,
        },
      },
      create: {
        engagementId: token.engagementId,
        clientId: token.engagement.clientId,
        declarationKey: decl.key,
        declarationText: decl.text,
        accepted: true,
        acceptedAt: now,
        ipAddress: ctx.ipAddress ?? undefined,
        userAgent: ctx.userAgent ?? undefined,
      },
      update: {
        accepted: true,
        acceptedAt: now,
        declarationText: decl.text,
        ipAddress: ctx.ipAddress ?? undefined,
        userAgent: ctx.userAgent ?? undefined,
      },
    });

    if (!existing?.accepted) {
      await writeAuditLog(
        {
          entityType: "ItrEngagement",
          entityId: token.engagementId,
          action: "CLIENT_DECLARATION_ACCEPTED",
          details: { declarationKey: decl.key },
        },
        { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
      );
    }
  }

  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
    select: { declarationKey: true, accepted: true, acceptedAt: true },
  });

  revalidatePath(`/approve/${rawToken}`);
  return {
    ok: true as const,
    allAccepted: allDeclarationsAccepted(records),
    declarations: MANDATORY_DECLARATIONS.map((d) => {
      const r = records.find((x) => x.declarationKey === d.key);
      return {
        key: d.key,
        text: d.text,
        accepted: r?.accepted ?? false,
        acceptedAt: r?.acceptedAt?.toISOString() ?? null,
      };
    }),
  };
}

export async function getMandatoryDeclarationStatusAction(rawToken: string) {
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };

  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
  });

  return {
    ok: true as const,
    declarations: MANDATORY_DECLARATIONS.map((d) => {
      const r = records.find((x) => x.declarationKey === d.key);
      return {
        key: d.key,
        text: d.text,
        accepted: r?.accepted ?? false,
        acceptedAt: r?.acceptedAt?.toISOString() ?? null,
      };
    }),
    allAccepted: allDeclarationsAccepted(records),
  };
}

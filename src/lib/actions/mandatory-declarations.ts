"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { hashApprovalToken } from "@/lib/token-hash";
import {
  allDeclarationsAccepted,
  getDeclarationsForKind,
  resolveDeclarationKind,
} from "@/lib/mandatory-declarations";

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
    include: {
      engagement: {
        include: {
          client: true,
          agreementTemplate: { select: { templateType: true } },
        },
      },
    },
  });
}

function declarationKindFromToken(
  token: NonNullable<Awaited<ReturnType<typeof findValidToken>>>
) {
  return resolveDeclarationKind({
    engagementKind: token.engagement.engagementKind,
    templateType: token.engagement.agreementTemplate?.templateType,
  });
}

function mapDeclarationStatus(
  kind: ReturnType<typeof resolveDeclarationKind>,
  records: { declarationKey: string; declarationText: string; accepted: boolean; acceptedAt: Date | null }[]
) {
  return getDeclarationsForKind(kind).map((d) => {
    const r = records.find((x) => x.declarationKey === d.key);
    return {
      key: d.key,
      text: r?.declarationText ?? d.text,
      accepted: r?.accepted ?? false,
      acceptedAt: r?.acceptedAt?.toISOString() ?? null,
    };
  });
}

export async function setMandatoryDeclarationAction(
  rawToken: string,
  declarationKey: string,
  accepted: boolean
) {
  const ctx = requestMeta();
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  const kind = declarationKindFromToken(token);
  const decl = getDeclarationsForKind(kind).find((d) => d.key === declarationKey);
  if (!decl) return { ok: false as const, error: "Unknown declaration." };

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
        details: { declarationKey: decl.key, declarationSet: kind },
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
    allAccepted: allDeclarationsAccepted(records, kind),
  };
}

export async function acceptAllMandatoryDeclarationsAction(rawToken: string) {
  const ctx = requestMeta();
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };
  if (token.engagement.approvalLocked) {
    return { ok: false as const, error: "This engagement is already approved." };
  }

  const kind = declarationKindFromToken(token);
  const declarations = getDeclarationsForKind(kind);
  const now = new Date();

  for (const decl of declarations) {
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
          details: { declarationKey: decl.key, declarationSet: kind },
        },
        { ipAddress: ctx.ipAddress, userAgent: ctx.userAgent }
      );
    }
  }

  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
  });

  revalidatePath(`/approve/${rawToken}`);
  return {
    ok: true as const,
    allAccepted: allDeclarationsAccepted(records, kind),
    declarations: mapDeclarationStatus(kind, records),
  };
}

export async function getMandatoryDeclarationStatusAction(rawToken: string) {
  const token = await findValidToken(rawToken);
  if (!token) return { ok: false as const, error: "Invalid or expired approval link." };

  const kind = declarationKindFromToken(token);
  const records = await prisma.mandatoryDeclarationAcceptance.findMany({
    where: { engagementId: token.engagementId },
  });

  return {
    ok: true as const,
    declarations: mapDeclarationStatus(kind, records),
    allAccepted: allDeclarationsAccepted(records, kind),
  };
}

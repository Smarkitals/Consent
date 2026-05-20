"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import {
  canArchiveClient,
  canArchiveEngagement,
  isRecordArchived,
} from "@/lib/record-protection";

const archiveSchema = z.object({
  reason: z.string().min(3, "Please provide a short reason for archiving.").max(500),
});

function requestMeta() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip"),
    ua: h.get("user-agent"),
  };
}

export async function archiveEngagementAction(engagementId: string, input: { reason: string }) {
  const user = await requirePermission(Permission.engagementsArchive);
  const parsed = archiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.errors[0]?.message ?? "Invalid reason" };
  }

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: {
      id: true,
      engagementCode: true,
      clientId: true,
      approvalLocked: true,
      approvalStatus: true,
      approvedAt: true,
      archivedAt: true,
      status: true,
    },
  });
  if (!engagement) return { ok: false as const, error: "Engagement not found" };

  const gate = canArchiveEngagement(engagement);
  if (!gate.allowed) return { ok: false as const, error: gate.reason! };

  const now = new Date();
  const { ip, ua } = requestMeta();
  const reason = parsed.data.reason.trim();

  await prisma.itrEngagement.update({
    where: { id: engagementId },
    data: {
      archivedAt: now,
      archivedByUserId: user.id,
      archiveReason: reason,
    },
  });

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagementId,
      action: "ENGAGEMENT_ARCHIVED",
      details: { engagementCode: engagement.engagementCode, reason },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/engagements");
  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath(`/admin/clients/${engagement.clientId}`);
  revalidatePath("/admin/clients");
  revalidatePath("/admin/dashboard");

  return { ok: true as const };
}

export async function archiveClientAction(clientId: string, input: { reason: string }) {
  const user = await requirePermission(Permission.clientsArchive);
  const parsed = archiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.errors[0]?.message ?? "Invalid reason" };
  }

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      engagements: {
        select: {
          id: true,
          engagementCode: true,
          approvalLocked: true,
          approvalStatus: true,
          approvedAt: true,
          archivedAt: true,
          status: true,
        },
      },
    },
  });
  if (!client) return { ok: false as const, error: "Client not found" };

  const gate = canArchiveClient(client, client.engagements);
  if (!gate.allowed) return { ok: false as const, error: gate.reason! };

  const now = new Date();
  const { ip, ua } = requestMeta();
  const reason = parsed.data.reason.trim();

  await prisma.$transaction(async (tx) => {
    await tx.client.update({
      where: { id: clientId },
      data: {
        archivedAt: now,
        archivedByUserId: user.id,
        archiveReason: reason,
      },
    });

    for (const e of client.engagements) {
      if (isRecordArchived(e)) continue;
      if (!canArchiveEngagement(e).allowed) continue;
      await tx.itrEngagement.update({
        where: { id: e.id },
        data: {
          archivedAt: now,
          archivedByUserId: user.id,
          archiveReason: `Archived with client: ${reason}`,
        },
      });
      await writeAuditLog(
        {
          entityType: "ItrEngagement",
          entityId: e.id,
          action: "ENGAGEMENT_ARCHIVED",
          details: { engagementCode: e.engagementCode, reason: `Client archive: ${reason}` },
        },
        { userId: user.id, ipAddress: ip, userAgent: ua }
      );
    }
  });

  await writeAuditLog(
    {
      entityType: "Client",
      entityId: clientId,
      action: "CLIENT_ARCHIVED",
      details: { clientCode: client.clientCode, reason },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");

  return { ok: true as const };
}

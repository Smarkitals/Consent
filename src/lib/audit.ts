import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type AuditContext = {
  userId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function writeAuditLog(
  input: {
    entityType: string;
    entityId: string;
    action: string;
    details?: Prisma.InputJsonValue;
  },
  ctx: AuditContext
) {
  await prisma.auditLog.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      details: input.details ?? undefined,
      userId: ctx.userId ?? undefined,
      ipAddress: ctx.ipAddress ?? undefined,
      userAgent: ctx.userAgent ?? undefined,
    },
  });
}

export function headersToAuditContext(headers: Headers): AuditContext {
  return {
    ipAddress: headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headers.get("x-real-ip"),
    userAgent: headers.get("user-agent"),
  };
}

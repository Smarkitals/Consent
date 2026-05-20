import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeEventType } from "@/lib/audit-events";

export type AuditLogFilters = {
  clientId?: string;
  engagementId?: string;
  eventType?: string;
  performedByUserId?: string;
  from?: string;
  to?: string;
  limit?: number;
};

export function parseAuditFilters(searchParams: Record<string, string | undefined>): AuditLogFilters {
  return {
    clientId: searchParams.clientId?.trim() || undefined,
    engagementId: searchParams.engagementId?.trim() || undefined,
    eventType: searchParams.eventType?.trim() || undefined,
    performedByUserId: searchParams.performedBy?.trim() || undefined,
    from: searchParams.from?.trim() || undefined,
    to: searchParams.to?.trim() || undefined,
    limit: searchParams.limit ? Math.min(10_000, Number(searchParams.limit) || 500) : 500,
  };
}

export function buildAuditLogWhere(filters: AuditLogFilters): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.clientId) where.clientId = filters.clientId;
  if (filters.engagementId) where.engagementId = filters.engagementId;

  if (filters.eventType) {
    if (filters.eventType === "PDF_DOWNLOADED") {
      where.eventType = { startsWith: "PDF_DOWNLOADED" };
    } else {
      const normalized = normalizeEventType(filters.eventType);
      where.OR = [
        { eventType: normalized },
        { action: filters.eventType },
        ...(filters.eventType !== normalized ? [{ action: normalized }] : []),
      ];
    }
  }

  if (filters.performedByUserId) {
    where.userId = filters.performedByUserId;
  }

  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) {
      const d = new Date(filters.from);
      if (!Number.isNaN(d.getTime())) where.createdAt.gte = d;
    }
    if (filters.to) {
      const d = new Date(filters.to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        where.createdAt.lte = d;
      }
    }
  }

  return where;
}

export async function queryAuditLogs(filters: AuditLogFilters) {
  const where = buildAuditLogWhere(filters);
  const limit = filters.limit ?? 500;

  return prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      eventType: true,
      action: true,
      entityType: true,
      entityId: true,
      clientId: true,
      engagementId: true,
      userId: true,
      performedByEmail: true,
      metadata: true,
      details: true,
      ipAddress: true,
      userAgent: true,
      createdAt: true,
      user: { select: { id: true, email: true, fullName: true, name: true } },
    },
  });
}

export async function loadAuditFilterOptions() {
  const [clients, engagements, staff] = await Promise.all([
    prisma.client.findMany({
      where: { archivedAt: null },
      orderBy: { name: "asc" },
      take: 500,
      select: { id: true, clientCode: true, name: true },
    }),
    prisma.itrEngagement.findMany({
      where: { archivedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 500,
      select: { id: true, engagementCode: true, client: { select: { name: true } } },
    }),
    prisma.user.findMany({
      orderBy: { email: "asc" },
      select: { id: true, email: true, fullName: true, name: true },
    }),
  ]);

  return { clients, engagements, staff };
}

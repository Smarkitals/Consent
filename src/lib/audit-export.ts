import { prisma } from "@/lib/prisma";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
import {
  buildAuditLogWhere,
  type AuditLogFilters,
} from "@/lib/audit-query";
import { normalizeEventType } from "@/lib/audit-events";

export type AuditExportRow = {
  id: string;
  createdAt: Date;
  eventType: string;
  eventLabel: string;
  clientId: string;
  clientCode: string;
  engagementId: string;
  engagementCode: string;
  performedBy: string;
  performedByEmail: string;
  ipAddress: string;
  userAgent: string;
  metadata: string;
};

function formatMetadata(metadata: unknown, details: unknown): string {
  const raw = metadata ?? details;
  if (raw === null || raw === undefined) return "";
  if (typeof raw === "string") return raw;
  try {
    return JSON.stringify(raw);
  } catch {
    return String(raw);
  }
}

export async function loadAuditExportRows(filters: AuditLogFilters = {}): Promise<AuditExportRow[]> {
  const limit = Math.min(filters.limit ?? 5000, 10_000);
  const logs = await prisma.auditLog.findMany({
    where: buildAuditLogWhere({ ...filters, limit }),
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { user: { select: { email: true, fullName: true, name: true } } },
  });

  const clientIds = Array.from(
    new Set(logs.map((l) => l.clientId).filter((id): id is string => Boolean(id)))
  );
  const engagementIds = Array.from(
    new Set(logs.map((l) => l.engagementId).filter((id): id is string => Boolean(id)))
  );

  const [clients, engagements] = await Promise.all([
    clientIds.length
      ? prisma.client.findMany({
          where: { id: { in: clientIds } },
          select: { id: true, clientCode: true },
        })
      : [],
    engagementIds.length
      ? prisma.itrEngagement.findMany({
          where: { id: { in: engagementIds } },
          select: { id: true, engagementCode: true, clientId: true },
        })
      : [],
  ]);

  const clientMap = new Map(clients.map((c) => [c.id, c.clientCode]));
  const engagementMap = new Map(
    engagements.map((e) => [e.id, { engagementCode: e.engagementCode, clientId: e.clientId }])
  );

  return logs.map((l) => {
    const eventType = normalizeEventType(l.eventType || l.action);
    const eng = l.engagementId ? engagementMap.get(l.engagementId) : undefined;
    const clientCode =
      (l.clientId && clientMap.get(l.clientId)) ||
      (eng?.clientId && clientMap.get(eng.clientId)) ||
      "";

    const performer =
      l.performedByEmail?.trim() ||
      l.user?.fullName?.trim() ||
      l.user?.name?.trim() ||
      l.user?.email?.trim() ||
      "System";

    return {
      id: l.id,
      createdAt: l.createdAt,
      eventType,
      eventLabel: labelAuditAction(eventType),
      clientId: l.clientId ?? eng?.clientId ?? "",
      clientCode,
      engagementId: l.engagementId ?? "",
      engagementCode: eng?.engagementCode ?? "",
      performedBy: performer,
      performedByEmail: l.performedByEmail ?? l.user?.email ?? "",
      ipAddress: l.ipAddress ?? "",
      userAgent: l.userAgent ?? "",
      metadata: formatMetadata(l.metadata, l.details),
    };
  });
}

export function auditRowsToCsv(rows: AuditExportRow[]): string {
  const header = [
    "ID",
    "Date/Time",
    "Event Type",
    "Client ID",
    "Client Code",
    "Engagement ID",
    "Engagement Code",
    "Performed By",
    "Performed By Email",
    "IP Address",
    "User Agent",
    "Metadata",
  ];

  const escape = (v: string) => {
    if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
    return v;
  };

  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.createdAt.toISOString(),
        r.eventLabel || r.eventType,
        r.clientId,
        r.clientCode,
        r.engagementId,
        r.engagementCode,
        r.performedBy,
        r.performedByEmail,
        r.ipAddress,
        r.userAgent,
        r.metadata,
      ]
        .map(escape)
        .join(",")
    ),
  ];

  return lines.join("\n");
}

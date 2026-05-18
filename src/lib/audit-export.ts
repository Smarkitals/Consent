import { prisma } from "@/lib/prisma";
import { labelAuditAction } from "@/lib/pdf/audit-labels";

export type AuditExportRow = {
  createdAt: Date;
  clientId: string;
  engagementId: string;
  action: string;
  actionLabel: string;
  performedBy: string;
  ipAddress: string;
  userAgent: string;
  details: string;
};

function formatDetails(details: unknown): string {
  if (details === null || details === undefined) return "";
  if (typeof details === "string") return details;
  try {
    return JSON.stringify(details);
  } catch {
    return String(details);
  }
}

export async function loadAuditExportRows(limit = 5000): Promise<AuditExportRow[]> {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { user: { select: { email: true, fullName: true, name: true } } },
  });

  const engagementIds = Array.from(
    new Set(logs.filter((l) => l.entityType === "ItrEngagement").map((l) => l.entityId))
  );
  const clientEntityIds = Array.from(
    new Set(logs.filter((l) => l.entityType === "Client").map((l) => l.entityId))
  );

  const engagements = engagementIds.length
    ? await prisma.itrEngagement.findMany({
        where: { id: { in: engagementIds } },
        select: {
          id: true,
          engagementCode: true,
          clientId: true,
          client: { select: { clientCode: true } },
        },
      })
    : [];

  const clientsOnly = clientEntityIds.length
    ? await prisma.client.findMany({
        where: { id: { in: clientEntityIds } },
        select: { id: true, clientCode: true },
      })
    : [];

  const engagementMap = new Map(
    engagements.map((e) => [
      e.id,
      { clientCode: e.client.clientCode, engagementCode: e.engagementCode, clientId: e.clientId },
    ])
  );
  const clientMap = new Map(clientsOnly.map((c) => [c.id, c.clientCode]));

  return logs.map((l) => {
    let clientId = "";
    let engagementId = "";

    if (l.entityType === "ItrEngagement") {
      const meta = engagementMap.get(l.entityId);
      if (meta) {
        clientId = meta.clientCode;
        engagementId = meta.engagementCode;
      }
    } else if (l.entityType === "Client") {
      clientId = clientMap.get(l.entityId) ?? "";
    }

    const performer =
      l.user?.fullName?.trim() || l.user?.name?.trim() || l.user?.email?.trim() || "System";

    return {
      createdAt: l.createdAt,
      clientId,
      engagementId,
      action: l.action,
      actionLabel: labelAuditAction(l.action),
      performedBy: performer,
      ipAddress: l.ipAddress ?? "",
      userAgent: l.userAgent ?? "",
      details: formatDetails(l.details),
    };
  });
}

export function auditRowsToCsv(rows: AuditExportRow[]): string {
  const header = [
    "Date/Time",
    "Client ID",
    "Engagement ID",
    "Action",
    "Performed By",
    "IP Address",
    "User Agent",
    "Remarks/Details",
  ];

  const escape = (v: string) => {
    if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
    return v;
  };

  const lines = [
    header.join(","),
    ...rows.map((r) =>
      [
        r.createdAt.toISOString(),
        r.clientId,
        r.engagementId,
        r.actionLabel || r.action,
        r.performedBy,
        r.ipAddress,
        r.userAgent,
        r.details,
      ]
        .map(escape)
        .join(",")
    ),
  ];

  return lines.join("\n");
}

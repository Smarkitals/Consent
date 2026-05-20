import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { normalizeEventType } from "@/lib/audit-events";

export type AuditContext = {
  userId?: string | null;
  performedByEmail?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type WriteAuditLogInput = {
  /** Canonical event type. */
  eventType?: string;
  /** @deprecated Use eventType — still accepted for existing call sites. */
  action?: string;
  entityType: string;
  entityId: string;
  clientId?: string | null;
  engagementId?: string | null;
  metadata?: Prisma.InputJsonValue;
  /** @deprecated Use metadata */
  details?: Prisma.InputJsonValue;
  performedByEmail?: string | null;
};

async function resolvePerformedByEmail(
  ctx: AuditContext,
  explicit?: string | null
): Promise<string | null> {
  if (explicit?.trim()) return explicit.trim();
  if (ctx.performedByEmail?.trim()) return ctx.performedByEmail.trim();
  if (!ctx.userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { email: true },
  });
  return user?.email ?? null;
}

async function resolveClientEngagementIds(input: WriteAuditLogInput): Promise<{
  clientId: string | null;
  engagementId: string | null;
}> {
  let clientId = input.clientId ?? null;
  let engagementId = input.engagementId ?? null;

  if (input.entityType === "Client" && input.entityId) {
    clientId = clientId ?? input.entityId;
  }

  if (input.entityType === "ItrEngagement" && input.entityId) {
    engagementId = engagementId ?? input.entityId;
    if (!clientId) {
      const row = await prisma.itrEngagement.findUnique({
        where: { id: input.entityId },
        select: { clientId: true },
      });
      clientId = row?.clientId ?? null;
    }
  }

  const meta = input.metadata ?? input.details;
  if (typeof meta === "object" && meta !== null && !Array.isArray(meta)) {
    const m = meta as Record<string, unknown>;
    if (!engagementId && typeof m.engagementId === "string") engagementId = m.engagementId;
    if (!clientId && typeof m.clientId === "string") clientId = m.clientId;
  }

  return { clientId, engagementId };
}

/**
 * Append-only audit entry. Updates and deletes are blocked at the Prisma layer.
 */
export async function writeAuditLog(input: WriteAuditLogInput, ctx: AuditContext) {
  const rawEvent = input.eventType ?? input.action;
  if (!rawEvent) {
    throw new Error("writeAuditLog requires eventType or action");
  }

  const eventType = normalizeEventType(rawEvent);
  const metadata = input.metadata ?? input.details;
  const { clientId, engagementId } = await resolveClientEngagementIds(input);
  const performedByEmail = await resolvePerformedByEmail(ctx, input.performedByEmail);

  await prisma.auditLog.create({
    data: {
      eventType,
      action: eventType,
      entityType: input.entityType,
      entityId: input.entityId,
      clientId: clientId ?? undefined,
      engagementId: engagementId ?? undefined,
      userId: ctx.userId ?? undefined,
      performedByEmail: performedByEmail ?? undefined,
      ipAddress: ctx.ipAddress ?? undefined,
      userAgent: ctx.userAgent ?? undefined,
      metadata: metadata ?? undefined,
      details: metadata ?? undefined,
    },
  });
}

export function headersToAuditContext(headers: Headers): AuditContext {
  return {
    ipAddress: headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headers.get("x-real-ip"),
    userAgent: headers.get("user-agent"),
  };
}

import { unstable_cache } from "next/cache";
import type { ConsentEmailStatus } from "@prisma/client";
import { EngagementStatus, pendingConsentStatusWhere } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { decryptInviteToken } from "@/lib/invite-cipher";
import { getSiteUrl } from "@/lib/site-url";
import { safeDbQuery, withDashboardDbQuery } from "@/lib/db/retry";
import { devLog } from "@/lib/dev-log";

const CACHE_REVALIDATE_SEC = 45;

export type DashboardStatKey = "clients" | "engagements" | "awaiting" | "approved";

export type DashboardEngagementRow = {
  id: string;
  client: string;
  year: string;
  consentEmail: string | null;
  taxRegime: string | null;
  consentEmailStatus: ConsentEmailStatus;
  copyUrl: string | null;
  expiresAt: string | null;
};

export type DashboardActivityItem = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor: string | null;
};

export type WidgetResult<T> = { ok: true; data: T } | { ok: false; data: T; syncing: true };

async function countClients() {
  return withDashboardDbQuery(() => prisma.client.count(), { label: "dashboard:client-count" });
}

async function countEngagements() {
  return withDashboardDbQuery(() => prisma.itrEngagement.count(), { label: "dashboard:engagement-count" });
}

async function countAwaitingConsent() {
  return withDashboardDbQuery(
    () => prisma.itrEngagement.count({ where: pendingConsentStatusWhere() }),
    { label: "dashboard:awaiting-count" }
  );
}

async function countApproved() {
  return withDashboardDbQuery(
    () => prisma.itrEngagement.count({ where: { status: EngagementStatus.APPROVED } }),
    { label: "dashboard:approved-count" }
  );
}

const cachedClientCount = unstable_cache(
  () => countClients(),
  ["dashboard", "client-count"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-stats"] }
);

const cachedEngagementCount = unstable_cache(
  () => countEngagements(),
  ["dashboard", "engagement-count"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-stats"] }
);

const cachedAwaitingCount = unstable_cache(
  () => countAwaitingConsent(),
  ["dashboard", "awaiting-count"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-stats"] }
);

const cachedApprovedCount = unstable_cache(
  () => countApproved(),
  ["dashboard", "approved-count"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-stats"] }
);

export async function fetchDashboardClientCount(): Promise<WidgetResult<number>> {
  const result = await safeDbQuery(() => cachedClientCount(), 0, { label: "dashboard:client-count" });
  return result.ok ? { ok: true, data: result.data } : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardEngagementCount(): Promise<WidgetResult<number>> {
  const result = await safeDbQuery(() => cachedEngagementCount(), 0, { label: "dashboard:engagement-count" });
  return result.ok ? { ok: true, data: result.data } : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardAwaitingCount(): Promise<WidgetResult<number>> {
  const result = await safeDbQuery(() => cachedAwaitingCount(), 0, { label: "dashboard:awaiting-count" });
  return result.ok ? { ok: true, data: result.data } : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardApprovedCount(): Promise<WidgetResult<number>> {
  const result = await safeDbQuery(() => cachedApprovedCount(), 0, { label: "dashboard:approved-count" });
  return result.ok ? { ok: true, data: result.data } : { ok: false, data: 0, syncing: true };
}

async function loadRecentEngagementRows(): Promise<DashboardEngagementRow[]> {
  const rows = await withDashboardDbQuery(
    () =>
      prisma.itrEngagement.findMany({
        select: {
          id: true,
          assessmentYear: true,
          consentEmail: true,
          taxRegime: true,
          consentEmailStatus: true,
          client: { select: { name: true, email: true } },
          approvalTokens: {
            where: { revokedAt: null, usedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { inviteCipherText: true, expiresAt: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 25,
      }),
    { label: "dashboard:recent-engagements" }
  );

  const base = getSiteUrl();
  return rows.map((e) => {
    const tok = e.approvalTokens[0];
    const raw = tok?.inviteCipherText ? decryptInviteToken(tok.inviteCipherText) : null;
    const copyUrl = raw ? `${base}/approve/${raw}` : null;
    return {
      id: e.id,
      client: e.client.name,
      year: e.assessmentYear,
      consentEmail: e.consentEmail ?? e.client.email,
      taxRegime: e.taxRegime,
      consentEmailStatus: e.consentEmailStatus,
      copyUrl,
      expiresAt: tok?.expiresAt.toISOString() ?? null,
    };
  });
}

const cachedRecentEngagements = unstable_cache(
  () => loadRecentEngagementRows(),
  ["dashboard", "recent-engagements"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-engagements"] }
);

export async function fetchDashboardRecentEngagements(): Promise<WidgetResult<DashboardEngagementRow[]>> {
  const result = await safeDbQuery(() => cachedRecentEngagements(), [], {
    label: "dashboard:recent-engagements",
  });
  return result.ok
    ? { ok: true, data: result.data }
    : { ok: false, data: [], syncing: true };
}

async function loadRecentActivityItems(): Promise<DashboardActivityItem[]> {
  const logs = await withDashboardDbQuery(
    () =>
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          createdAt: true,
          user: { select: { email: true, name: true } },
        },
      }),
    { label: "dashboard:recent-activity" }
  );

  return logs.map((log) => ({
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    createdAt: log.createdAt.toISOString(),
    actor: log.user?.name ?? log.user?.email ?? null,
  }));
}

const cachedRecentActivity = unstable_cache(
  () => loadRecentActivityItems(),
  ["dashboard", "recent-activity"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-activity"] }
);

export async function fetchDashboardRecentActivity(): Promise<WidgetResult<DashboardActivityItem[]>> {
  const result = await safeDbQuery(() => cachedRecentActivity(), [], {
    label: "dashboard:recent-activity",
  });
  return result.ok
    ? { ok: true, data: result.data }
    : { ok: false, data: [], syncing: true };
}

export type DashboardLoadSnapshot = {
  clients: WidgetResult<number>;
  engagements: WidgetResult<number>;
  awaiting: WidgetResult<number>;
  approved: WidgetResult<number>;
  recentEngagements: WidgetResult<DashboardEngagementRow[]>;
  recentActivity: WidgetResult<DashboardActivityItem[]>;
  anySyncing: boolean;
};

/**
 * Loads all dashboard widgets in parallel; failures are isolated per widget.
 */
export async function loadDashboardSnapshot(): Promise<DashboardLoadSnapshot> {
  const [
    clients,
    engagements,
    awaiting,
    approved,
    recentEngagements,
    recentActivity,
  ] = await Promise.allSettled([
    fetchDashboardClientCount(),
    fetchDashboardEngagementCount(),
    fetchDashboardAwaitingCount(),
    fetchDashboardApprovedCount(),
    fetchDashboardRecentEngagements(),
    fetchDashboardRecentActivity(),
  ]);

  const settle = <T>(r: PromiseSettledResult<T>, fallback: T): T =>
    r.status === "fulfilled" ? r.value : fallback;

  const snapshot = {
    clients: settle(clients, { ok: false, data: 0, syncing: true } as WidgetResult<number>),
    engagements: settle(engagements, { ok: false, data: 0, syncing: true } as WidgetResult<number>),
    awaiting: settle(awaiting, { ok: false, data: 0, syncing: true } as WidgetResult<number>),
    approved: settle(approved, { ok: false, data: 0, syncing: true } as WidgetResult<number>),
    recentEngagements: settle(recentEngagements, {
      ok: false,
      data: [],
      syncing: true,
    } as WidgetResult<DashboardEngagementRow[]>),
    recentActivity: settle(recentActivity, {
      ok: false,
      data: [],
      syncing: true,
    } as WidgetResult<DashboardActivityItem[]>),
    anySyncing: false,
  };

  snapshot.anySyncing =
    !snapshot.clients.ok ||
    !snapshot.engagements.ok ||
    !snapshot.awaiting.ok ||
    !snapshot.approved.ok ||
    !snapshot.recentEngagements.ok ||
    !snapshot.recentActivity.ok;

  if (clients.status === "rejected") devLog("[dashboard] client count rejected", clients.reason);
  if (engagements.status === "rejected") devLog("[dashboard] engagement count rejected", engagements.reason);
  if (awaiting.status === "rejected") devLog("[dashboard] awaiting count rejected", awaiting.reason);
  if (approved.status === "rejected") devLog("[dashboard] approved count rejected", approved.reason);
  if (recentEngagements.status === "rejected") {
    devLog("[dashboard] recent engagements rejected", recentEngagements.reason);
  }
  if (recentActivity.status === "rejected") devLog("[dashboard] recent activity rejected", recentActivity.reason);

  return snapshot;
}

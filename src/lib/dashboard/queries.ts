import { unstable_cache } from "next/cache";
import type { ConsentEmailStatus } from "@prisma/client";
import { EngagementStatus, pendingConsentStatusWhere } from "@/lib/engagement-status";
import { activeClientWhere, activeEngagementWhere } from "@/lib/record-protection";
import { prisma } from "@/lib/prisma";
import { decryptInviteToken } from "@/lib/invite-cipher";
import { getSiteUrl } from "@/lib/site-url";
import { safeDbQuery, withDashboardDbQuery } from "@/lib/db/retry";
import { devLog } from "@/lib/dev-log";

const CACHE_REVALIDATE_SEC = 45;
const RECENT_ENGAGEMENTS_LIMIT = 12;
const RECENT_ACTIVITY_LIMIT = 10;

type DashboardStatCounts = {
  clients: number;
  engagements: number;
  awaiting: number;
  approved: number;
};

const EMPTY_STAT_COUNTS: DashboardStatCounts = {
  clients: 0,
  engagements: 0,
  awaiting: 0,
  approved: 0,
};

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
  return withDashboardDbQuery(
    () => prisma.client.count({ where: activeClientWhere() }),
    { label: "dashboard:client-count" }
  );
}

async function countEngagements() {
  return withDashboardDbQuery(
    () => prisma.itrEngagement.count({ where: activeEngagementWhere() }),
    { label: "dashboard:engagement-count" }
  );
}

async function countAwaitingConsent() {
  return withDashboardDbQuery(
    () => prisma.itrEngagement.count({ where: pendingConsentStatusWhere() }),
    { label: "dashboard:awaiting-count" }
  );
}

async function countApproved() {
  return withDashboardDbQuery(
    () =>
      prisma.itrEngagement.count({
        where: { ...activeEngagementWhere(), status: EngagementStatus.APPROVED },
      }),
    { label: "dashboard:approved-count" }
  );
}

/** Parallel count queries for summary cards (single cache entry). */
async function loadDashboardStatCounts(): Promise<{
  clients: number;
  engagements: number;
  awaiting: number;
  approved: number;
}> {
  const [clients, engagements, awaiting, approved] = await Promise.all([
    countClients(),
    countEngagements(),
    countAwaitingConsent(),
    countApproved(),
  ]);
  return { clients, engagements, awaiting, approved };
}

const cachedStatCounts = unstable_cache(
  () => loadDashboardStatCounts(),
  ["dashboard", "stat-counts"],
  { revalidate: CACHE_REVALIDATE_SEC, tags: ["dashboard-stats"] }
);

async function loadStatCountsWidget(): Promise<WidgetResult<DashboardStatCounts>> {
  const result = await safeDbQuery(() => cachedStatCounts(), EMPTY_STAT_COUNTS, {
    label: "dashboard:stat-counts",
  });
  return result.ok
    ? { ok: true, data: result.data }
    : { ok: false, data: EMPTY_STAT_COUNTS, syncing: true };
}

export async function fetchDashboardClientCount(): Promise<WidgetResult<number>> {
  const bundle = await loadStatCountsWidget();
  return bundle.ok
    ? { ok: true, data: bundle.data.clients }
    : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardEngagementCount(): Promise<WidgetResult<number>> {
  const bundle = await loadStatCountsWidget();
  return bundle.ok
    ? { ok: true, data: bundle.data.engagements }
    : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardAwaitingCount(): Promise<WidgetResult<number>> {
  const bundle = await loadStatCountsWidget();
  return bundle.ok
    ? { ok: true, data: bundle.data.awaiting }
    : { ok: false, data: 0, syncing: true };
}

export async function fetchDashboardApprovedCount(): Promise<WidgetResult<number>> {
  const bundle = await loadStatCountsWidget();
  return bundle.ok
    ? { ok: true, data: bundle.data.approved }
    : { ok: false, data: 0, syncing: true };
}

/** All stat counts in one round-trip (used by sync banner). */
export async function fetchDashboardStatCountsBundle(): Promise<{
  clients: WidgetResult<number>;
  engagements: WidgetResult<number>;
  awaiting: WidgetResult<number>;
  approved: WidgetResult<number>;
  anySyncing: boolean;
}> {
  const bundle = await loadStatCountsWidget();
  if (!bundle.ok) {
    const failed: WidgetResult<number> = { ok: false, data: 0, syncing: true };
    return {
      clients: failed,
      engagements: failed,
      awaiting: failed,
      approved: failed,
      anySyncing: true,
    };
  }
  const d = bundle.data;
  return {
    clients: { ok: true, data: d.clients },
    engagements: { ok: true, data: d.engagements },
    awaiting: { ok: true, data: d.awaiting },
    approved: { ok: true, data: d.approved },
    anySyncing: false,
  };
}

async function loadRecentEngagementRows(): Promise<DashboardEngagementRow[]> {
  const now = new Date();
  const rows = await withDashboardDbQuery(
    () =>
      prisma.itrEngagement.findMany({
        where: activeEngagementWhere(),
        select: {
          id: true,
          assessmentYear: true,
          consentEmail: true,
          taxRegime: true,
          consentEmailStatus: true,
          client: { select: { name: true, email: true } },
          approvalTokens: {
            where: { revokedAt: null, usedAt: null, expiresAt: { gt: now } },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { inviteCipherText: true, expiresAt: true },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: RECENT_ENGAGEMENTS_LIMIT,
      }),
    { label: "dashboard:recent-engagements" }
  );

  const base = getSiteUrl();
  return rows.map((e) => {
    const tok = e.approvalTokens[0];
    const raw = tok?.inviteCipherText ? decryptInviteToken(tok.inviteCipherText) : null;
    return {
      id: e.id,
      client: e.client.name,
      year: e.assessmentYear,
      consentEmail: e.consentEmail ?? e.client.email,
      taxRegime: e.taxRegime,
      consentEmailStatus: e.consentEmailStatus,
      copyUrl: raw ? `${base}/approve/${raw}` : null,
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
        take: RECENT_ACTIVITY_LIMIT,
        select: {
          id: true,
          eventType: true,
          action: true,
          entityType: true,
          entityId: true,
          createdAt: true,
          performedByEmail: true,
        },
      }),
    { label: "dashboard:recent-activity" }
  );

  return logs.map((log) => ({
    id: log.id,
    action: log.eventType || log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    createdAt: log.createdAt.toISOString(),
    actor: log.performedByEmail,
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

const FAILED_COUNT: WidgetResult<number> = { ok: false, data: 0, syncing: true };
const FAILED_ENGAGEMENTS: WidgetResult<DashboardEngagementRow[]> = { ok: false, data: [], syncing: true };
const FAILED_ACTIVITY: WidgetResult<DashboardActivityItem[]> = { ok: false, data: [], syncing: true };

function settleWidget<T>(r: PromiseSettledResult<T>, fallback: T): T {
  return r.status === "fulfilled" ? r.value : fallback;
}

/**
 * Loads all dashboard widgets in parallel; failures are isolated per widget.
 */
export async function loadDashboardSnapshot(): Promise<DashboardLoadSnapshot> {
  const [stats, recentEngagements, recentActivity] = await Promise.allSettled([
    fetchDashboardStatCountsBundle(),
    fetchDashboardRecentEngagements(),
    fetchDashboardRecentActivity(),
  ]);

  const statsBundle = settleWidget(stats, {
    clients: FAILED_COUNT,
    engagements: FAILED_COUNT,
    awaiting: FAILED_COUNT,
    approved: FAILED_COUNT,
    anySyncing: true,
  });

  const snapshot: DashboardLoadSnapshot = {
    clients: statsBundle.clients,
    engagements: statsBundle.engagements,
    awaiting: statsBundle.awaiting,
    approved: statsBundle.approved,
    recentEngagements: settleWidget(recentEngagements, FAILED_ENGAGEMENTS),
    recentActivity: settleWidget(recentActivity, FAILED_ACTIVITY),
    anySyncing:
      statsBundle.anySyncing ||
      !settleWidget(recentEngagements, FAILED_ENGAGEMENTS).ok ||
      !settleWidget(recentActivity, FAILED_ACTIVITY).ok,
  };

  if (stats.status === "rejected") devLog("[dashboard] stat counts rejected", stats.reason);
  if (recentEngagements.status === "rejected") {
    devLog("[dashboard] recent engagements rejected", recentEngagements.reason);
  }
  if (recentActivity.status === "rejected") devLog("[dashboard] recent activity rejected", recentActivity.reason);

  return snapshot;
}

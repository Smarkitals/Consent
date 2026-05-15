import Link from "next/link";
import type { ConsentEmailStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decryptInviteToken } from "@/lib/invite-cipher";
import { getSiteUrl } from "@/lib/site-url";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import { withDbRetry, safeDbQuery } from "@/lib/db/retry";
import { AdminNotice } from "@/components/admin/admin-notice";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ConsentEmailStatusBadge } from "@/components/admin/consent-email-status-badge";

export const dynamic = "force-dynamic";

type DashboardData = {
  clients: number;
  engagements: number;
  awaiting: number;
  approved: number;
  tableRows: {
    id: string;
    client: string;
    year: string;
    consentEmail: string | null;
    taxRegime: string | null;
    consentEmailStatus: ConsentEmailStatus;
    copyUrl: string | null;
    expiresAt: string | null;
  }[];
  recentActivity: {
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
    actor: string | null;
  }[];
  statsUnavailable: boolean;
  activityUnavailable: boolean;
};

async function loadDashboardData(): Promise<DashboardData> {
  const countsResult = await safeDbQuery(
    () =>
      withDbRetry(
        () =>
          Promise.all([
            prisma.client.count(),
            prisma.itrEngagement.count(),
            prisma.itrEngagement.count({ where: { status: "AWAITING_APPROVAL" } }),
            prisma.itrEngagement.count({ where: { status: "APPROVED" } }),
          ]),
        { label: "dashboard:counts" }
      ),
    [0, 0, 0, 0] as [number, number, number, number],
    { label: "dashboard:counts" }
  );

  const [clients, engagements, awaiting, approved] = countsResult.data;

  const rowsResult = await safeDbQuery(
    () =>
      withDbRetry(
        () =>
          prisma.itrEngagement.findMany({
            include: {
              client: { select: { name: true, email: true } },
              approvalTokens: {
                where: { revokedAt: null, usedAt: null, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: "desc" },
                take: 1,
              },
            },
            orderBy: { updatedAt: "desc" },
            take: 25,
          }),
        { label: "dashboard:engagements" }
      ),
    [],
    { label: "dashboard:engagements" }
  );

  const activityResult = await safeDbQuery(
    () =>
      withDbRetry(
        () =>
          prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 12,
            include: { user: { select: { email: true, name: true } } },
          }),
        { label: "dashboard:audit" }
      ),
    [],
    { label: "dashboard:audit" }
  );

  const base = getSiteUrl();
  const tableRows = rowsResult.data.map((e) => {
    const tok = e.approvalTokens[0];
    const raw = tok ? decryptInviteToken(tok.inviteCipherText) : null;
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

  const statsUnavailable = !countsResult.ok || !rowsResult.ok;
  const activityUnavailable = !activityResult.ok;

  return {
    clients,
    engagements,
    awaiting,
    approved,
    tableRows,
    recentActivity: activityResult.data.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      createdAt: log.createdAt.toISOString(),
      actor: log.user?.name ?? log.user?.email ?? null,
    })),
    statsUnavailable,
    activityUnavailable,
  };
}

export default async function DashboardPage() {
  const session = await resolveAdminSession("dashboard");
  const data = await loadDashboardData();
  const greeting = session.profile?.name ?? session.supabaseUser?.email ?? "Admin";

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">Overview</p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--text-charcoal)]">Dashboard</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          Welcome back, {greeting}. At-a-glance consent activity and recent audit events.
        </p>
        <AdminNotice kind="profile" visible={Boolean(session.profile?.isFallback)} />
        <AdminNotice kind="stats" visible={data.statsUnavailable} />
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-[var(--text-muted)]">Clients</CardDescription>
            <CardTitle className="font-serif text-3xl text-[var(--text-charcoal)]">
              {data.statsUnavailable && data.clients === 0 ? "—" : data.clients}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/admin/clients" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
              Manage clients
            </Link>
          </CardContent>
        </Card>
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-[var(--text-muted)]">Engagements</CardDescription>
            <CardTitle className="font-serif text-3xl text-[var(--text-charcoal)]">
              {data.statsUnavailable && data.engagements === 0 ? "—" : data.engagements}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/admin/engagements" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
              View all
            </Link>
          </CardContent>
        </Card>
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-[var(--text-muted)]">Awaiting client</CardDescription>
            <CardTitle className="font-serif text-3xl text-[var(--text-charcoal)]">
              {data.statsUnavailable && data.awaiting === 0 ? "—" : data.awaiting}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">OTP consent in progress</p>
          </CardContent>
        </Card>
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-[var(--text-muted)]">Approved</CardDescription>
            <CardTitle className="font-serif text-3xl text-[var(--text-charcoal)]">
              {data.statsUnavailable && data.approved === 0 ? "—" : data.approved}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[var(--text-muted)]">Locked records</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Recent engagements</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Latest engagements with consent email status and copyable links when active.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  <th className="py-3 pr-4 font-medium">Client</th>
                  <th className="py-3 pr-4 font-medium">Year</th>
                  <th className="py-3 pr-4 font-medium">Email</th>
                  <th className="py-3 pr-4 font-medium">Tax regime</th>
                  <th className="py-3 pr-4 font-medium">Email status</th>
                  <th className="py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.tableRows.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--border-soft)]/80 last:border-0">
                    <td className="py-4 pr-4 font-medium text-[var(--text-charcoal)]">{row.client}</td>
                    <td className="py-4 pr-4 text-[var(--text-charcoal)]">{row.year}</td>
                    <td className="py-4 pr-4 text-xs text-[var(--text-muted)]">{row.consentEmail ?? "—"}</td>
                    <td className="py-4 pr-4 text-[var(--text-charcoal)]">{row.taxRegime ?? "—"}</td>
                    <td className="py-4 pr-4">
                      <ConsentEmailStatusBadge status={row.consentEmailStatus} />
                    </td>
                    <td className="py-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                        <CopyLinkButton url={row.copyUrl} />
                        <Link
                          href={`/admin/engagements/${row.id}`}
                          className="text-xs font-medium text-[var(--accent-forest)] hover:underline"
                        >
                          Detail
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
                {data.tableRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[var(--text-muted)]">
                      {data.statsUnavailable
                        ? "Engagement list is temporarily unavailable."
                        : "No engagements yet."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Recent activity</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">Latest audit trail events.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {data.recentActivity.map((item) => (
                <li key={item.id} className="border-b border-[var(--border-soft)]/70 pb-4 last:border-0 last:pb-0">
                  <p className="text-sm font-medium text-[var(--text-charcoal)]">{item.action}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {item.entityType} · {item.entityId.slice(0, 8)}…
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {new Date(item.createdAt).toLocaleString()}
                    {item.actor ? ` · ${item.actor}` : null}
                  </p>
                </li>
              ))}
              {data.recentActivity.length === 0 ? (
                <li className="py-6 text-center text-sm text-[var(--text-muted)]">
                  {data.activityUnavailable
                    ? "Activity feed is temporarily unavailable."
                    : "No audit events yet."}
                </li>
              ) : null}
            </ul>
            <Link
              href="/admin/audit"
              className="mt-4 inline-block text-sm font-medium text-[var(--accent-forest)] hover:underline"
            >
              Full audit trail
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

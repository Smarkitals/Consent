import { Suspense } from "react";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import { AdminNotice } from "@/components/admin/admin-notice";
import { DashboardStatsGrid } from "@/components/admin/dashboard/stats-grid";
import { DashboardRecentEngagements } from "@/components/admin/dashboard/recent-engagements";
import { DashboardRecentActivity } from "@/components/admin/dashboard/recent-activity";
import { DashboardSyncNotice } from "@/components/admin/dashboard/sync-notice";
import {
  StatCardSkeleton,
  RecentEngagementsSkeleton,
  RecentActivitySkeleton,
} from "@/components/admin/dashboard/dashboard-skeletons";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await resolveAdminSession("dashboard");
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
        <Suspense fallback={null}>
          <DashboardSyncNotice />
        </Suspense>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Suspense
          fallback={
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          }
        >
          <DashboardStatsGrid />
        </Suspense>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Suspense fallback={<RecentEngagementsSkeleton />}>
          <DashboardRecentEngagements />
        </Suspense>
        <Suspense fallback={<RecentActivitySkeleton />}>
          <DashboardRecentActivity />
        </Suspense>
      </div>
    </div>
  );
}

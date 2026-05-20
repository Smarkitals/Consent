import { Suspense } from "react";
import {
  DashboardApprovedStatCard,
  DashboardAwaitingStatCard,
  DashboardClientStatCard,
  DashboardEngagementStatCard,
} from "@/components/admin/dashboard/stat-card";
import { StatCardSkeleton } from "@/components/admin/dashboard/dashboard-skeletons";

/** Each stat card streams independently — one failure does not block the others. */
export function DashboardStatsGrid() {
  return (
    <>
      <Suspense fallback={<StatCardSkeleton />}>
        <DashboardClientStatCard />
      </Suspense>
      <Suspense fallback={<StatCardSkeleton />}>
        <DashboardEngagementStatCard />
      </Suspense>
      <Suspense fallback={<StatCardSkeleton />}>
        <DashboardAwaitingStatCard />
      </Suspense>
      <Suspense fallback={<StatCardSkeleton />}>
        <DashboardApprovedStatCard />
      </Suspense>
    </>
  );
}

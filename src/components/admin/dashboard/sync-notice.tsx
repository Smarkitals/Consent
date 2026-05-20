import { AdminNotice } from "@/components/admin/admin-notice";
import { fetchDashboardStatCountsBundle } from "@/lib/dashboard/queries";

/** Lightweight sync banner — counts only, no list widgets. */
export async function DashboardSyncNotice() {
  const bundle = await fetchDashboardStatCountsBundle();
  return <AdminNotice kind="sync" visible={bundle.anySyncing} />;
}

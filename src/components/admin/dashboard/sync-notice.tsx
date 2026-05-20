import { AdminNotice } from "@/components/admin/admin-notice";
import { loadDashboardSnapshot } from "@/lib/dashboard/queries";

export async function DashboardSyncNotice() {
  const snapshot = await loadDashboardSnapshot();
  return <AdminNotice kind="sync" visible={snapshot.anySyncing} />;
}

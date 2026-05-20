import Link from "next/link";
import { fetchDashboardRecentActivity } from "@/lib/dashboard/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SYNCING_COPY = "Could not load activity. The rest of the console is still available.";

export async function DashboardRecentActivity() {
  const result = await fetchDashboardRecentActivity();

  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-2">
      <CardHeader>
        <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Recent activity</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">Latest audit trail events.</CardDescription>
      </CardHeader>
      <CardContent>
        {!result.ok ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]" role="status">
            {SYNCING_COPY}
          </p>
        ) : (
          <ul className="space-y-4">
            {result.data.map((item) => (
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
            {result.data.length === 0 ? (
              <li className="py-6 text-center text-sm text-[var(--text-muted)]">No audit events yet.</li>
            ) : null}
          </ul>
        )}
        <Link
          href="/admin/audit"
          className="mt-4 inline-block text-sm font-medium text-[var(--accent-forest)] hover:underline"
        >
          Full audit trail
        </Link>
      </CardContent>
    </Card>
  );
}

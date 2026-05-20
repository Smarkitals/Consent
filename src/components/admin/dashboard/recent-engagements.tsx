import Link from "next/link";
import { fetchDashboardRecentEngagements } from "@/lib/dashboard/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ConsentEmailStatusBadge } from "@/components/admin/consent-email-status-badge";

const SYNCING_COPY = "Could not load engagements. The rest of the console is still available.";

export async function DashboardRecentEngagements() {
  const result = await fetchDashboardRecentEngagements();

  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-3">
      <CardHeader>
        <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Recent engagements</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">
          Latest engagements with consent email status and copyable links when active.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        {!result.ok ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]" role="status">
            {SYNCING_COPY}
          </p>
        ) : (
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
              {result.data.map((row) => (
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
              {result.data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[var(--text-muted)]">
                    No engagements yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

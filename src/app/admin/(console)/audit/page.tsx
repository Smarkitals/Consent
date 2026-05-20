import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuditDownloadButtons } from "@/components/admin/audit-download-buttons";
import { AuditFiltersForm } from "@/components/admin/audit-filters";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
import { parseAuditFilters, queryAuditLogs, loadAuditFilterOptions } from "@/lib/audit-query";
import { normalizeEventType } from "@/lib/audit-events";
import { requireAuthUser } from "@/lib/auth/guards";
import { capabilitiesForRole } from "@/lib/auth/capabilities";

export const dynamic = "force-dynamic";

function buildExportQueryString(params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v?.trim()) q.set(k, v.trim());
  }
  q.set("limit", "5000");
  return q.toString();
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Record<string, string | undefined>;
}) {
  const caps = capabilitiesForRole((await requireAuthUser()).role);
  const filters = parseAuditFilters(searchParams);
  const [logs, filterOptions] = await Promise.all([
    queryAuditLogs(filters),
    loadAuditFilterOptions(),
  ]);

  const exportQuery = buildExportQueryString(searchParams);

  const clientOptions = filterOptions.clients.map((c) => ({
    id: c.id,
    label: `${c.clientCode} — ${c.name}`,
  }));
  const engagementOptions = filterOptions.engagements.map((e) => ({
    id: e.id,
    label: `${e.engagementCode} (${e.client.name})`,
  }));
  const staffOptions = filterOptions.staff.map((u) => ({
    id: u.id,
    label: u.fullName?.trim() || u.name?.trim() || u.email,
  }));

  const clientCodeById = new Map(filterOptions.clients.map((c) => [c.id, c.clientCode]));
  const engagementCodeById = new Map(
    filterOptions.engagements.map((e) => [e.id, e.engagementCode])
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
            Audit trail
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">Consent history</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
            Append-only evidence log — events cannot be edited or deleted. Filter and export CSV or PDF for
            compliance review.
          </p>
        </div>
        {caps.auditExport ? <AuditDownloadButtons queryString={exportQuery} /> : null}
      </header>

      <Suspense fallback={null}>
        <AuditFiltersForm
          clients={clientOptions}
          engagements={engagementOptions}
          staff={staffOptions}
        />
      </Suspense>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Events</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Showing up to {filters.limit ?? 500} matching entries (newest first).
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-3 pr-3 font-medium">Time</th>
                <th className="py-3 pr-3 font-medium">Event</th>
                <th className="py-3 pr-3 font-medium">Client</th>
                <th className="py-3 pr-3 font-medium">Engagement</th>
                <th className="py-3 pr-3 font-medium">Performed by</th>
                <th className="py-3 pr-3 font-medium">IP</th>
                <th className="py-3 font-medium">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const eventType = normalizeEventType(l.eventType || l.action);
                const clientCode = l.clientId ? clientCodeById.get(l.clientId) : undefined;
                const engagementCode = l.engagementId
                  ? engagementCodeById.get(l.engagementId)
                  : undefined;

                return (
                  <tr key={l.id} className="border-b border-[var(--border-soft)]/70 align-top last:border-0">
                    <td className="py-4 pr-3 whitespace-nowrap text-xs text-[var(--text-muted)]">
                      {l.createdAt.toLocaleString()}
                    </td>
                    <td className="py-4 pr-3">
                      <p className="font-medium text-[var(--text-charcoal)]">{labelAuditAction(eventType)}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">{eventType}</p>
                    </td>
                    <td className="py-4 pr-3 font-mono text-xs text-[var(--text-charcoal)]">
                      {clientCode ?? (l.clientId ? l.clientId.slice(0, 8) : "—")}
                    </td>
                    <td className="py-4 pr-3 font-mono text-xs text-[var(--text-charcoal)]">
                      {engagementCode ?? (l.engagementId ? l.engagementId.slice(0, 8) : "—")}
                    </td>
                    <td className="py-4 pr-3 text-xs text-[var(--text-charcoal)]">
                      {l.performedByEmail ?? l.user?.email ?? "—"}
                    </td>
                    <td className="py-4 pr-3 font-mono text-xs text-[var(--text-muted)]">
                      {l.ipAddress ?? "—"}
                    </td>
                    <td className="py-4 text-xs text-[var(--text-muted)]">
                      <div className="max-w-xs truncate" title={JSON.stringify(l.metadata ?? l.details ?? {})}>
                        {JSON.stringify(l.metadata ?? l.details ?? {})}
                      </div>
                      {l.userAgent ? (
                        <div className="mt-1 truncate text-[10px] text-[var(--text-muted)]/80" title={l.userAgent}>
                          {l.userAgent}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-muted)]">
                    No audit events match these filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

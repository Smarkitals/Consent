import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuditDownloadButtons } from "@/components/admin/audit-download-buttons";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: { select: { email: true } } },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
            Audit trail
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">Consent history</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
            Primary evidence system for Phase 1 — immutable log of engagements, declarations, consent emails, OTP
            verification, and staff actions with IP and user agent where recorded.
          </p>
        </div>
        <AuditDownloadButtons />
      </header>
      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Recent events</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">Latest 200 entries company-wide.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-3 pr-4 font-medium">Time</th>
                <th className="py-3 pr-4 font-medium">Action</th>
                <th className="py-3 pr-4 font-medium">Entity</th>
                <th className="py-3 pr-4 font-medium">Actor</th>
                <th className="py-3 pr-4 font-medium">IP</th>
                <th className="py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-[var(--border-soft)]/70 align-top last:border-0">
                  <td className="py-4 pr-4 whitespace-nowrap text-xs text-[var(--text-muted)]">
                    {l.createdAt.toLocaleString()}
                  </td>
                  <td className="py-4 pr-4 font-medium text-[var(--text-charcoal)]">{l.action}</td>
                  <td className="py-4 pr-4 text-[var(--text-charcoal)]">
                    <div className="text-xs text-[var(--text-muted)]">{l.entityType}</div>
                    <div className="font-mono text-xs">{l.entityId}</div>
                  </td>
                  <td className="py-4 pr-4 text-[var(--text-charcoal)]">{l.user?.email ?? "—"}</td>
                  <td className="py-4 pr-4 font-mono text-xs text-[var(--text-muted)]">{l.ipAddress ?? "—"}</td>
                  <td className="py-4 text-xs text-[var(--text-muted)]">
                    <div className="max-w-md truncate" title={JSON.stringify(l.details ?? {})}>
                      {JSON.stringify(l.details ?? {})}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-[var(--text-muted)]/80" title={l.userAgent ?? ""}>
                      {l.userAgent ?? ""}
                    </div>
                  </td>
                </tr>
              ))}
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[var(--text-muted)]">
                    No audit events yet.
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

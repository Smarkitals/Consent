import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EngagementStatus } from "@prisma/client";
import { ensureAllEngagementsHaveCodes } from "@/lib/engagement-code";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConsentEmailStatusBadge } from "@/components/admin/consent-email-status-badge";
import { EngagementTableActions } from "@/components/admin/engagement-table-actions";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const statusLabel: Record<EngagementStatus, string> = {
  DRAFT: "Draft",
  AWAITING_APPROVAL: "Awaiting approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export default async function EngagementsPage() {
  await ensureAllEngagementsHaveCodes();

  const engagements = await prisma.itrEngagement.findMany({
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      client: {
        select: {
          name: true,
          email: true,
          clientCode: true,
        },
      },
    },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
            Engagements
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">ITR engagements</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Universal view for all staff — consent workflows, links, and email status company-wide.
          </p>
        </div>
        <Link href="/admin/engagements/new">
          <Button variant="forest">New engagement</Button>
        </Link>
      </header>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">All engagements</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">Latest 200 engagements by last update.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1280px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-3 pr-3 font-medium">Client ID</th>
                <th className="py-3 pr-3 font-medium">Engagement ID</th>
                <th className="py-3 pr-3 font-medium">Client name</th>
                <th className="py-3 pr-3 font-medium">Assessment year</th>
                <th className="py-3 pr-3 font-medium">Consent email</th>
                <th className="py-3 pr-3 font-medium">Tax regime</th>
                <th className="py-3 pr-3 font-medium">Email status</th>
                <th className="py-3 pr-3 font-medium">Status</th>
                <th className="py-3 pr-3 font-medium">Updated</th>
                <th className="py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {engagements.map((e) => (
                <tr key={e.id} className="border-b border-[var(--border-soft)]/70 last:border-0">
                  <td className="py-4 pr-3 font-mono text-xs text-[var(--accent-forest)]">
                    {e.client.clientCode}
                  </td>
                  <td className="py-4 pr-3 font-mono text-xs text-[var(--text-charcoal)]">{e.engagementCode}</td>
                  <td className="py-4 pr-3 font-medium text-[var(--text-charcoal)]">
                    <Link href={`/admin/clients/${e.clientId}`} className="hover:underline">
                      {e.client.name}
                    </Link>
                  </td>
                  <td className="py-4 pr-3 text-[var(--text-charcoal)]">{e.assessmentYear}</td>
                  <td className="py-4 pr-3 text-xs text-[var(--text-muted)]">{e.consentEmail ?? e.client.email}</td>
                  <td className="py-4 pr-3 text-[var(--text-charcoal)]">{e.taxRegime ?? "—"}</td>
                  <td className="py-4 pr-3">
                    <ConsentEmailStatusBadge status={e.consentEmailStatus} />
                  </td>
                  <td className="py-4 pr-3 text-[var(--text-charcoal)]">{statusLabel[e.status]}</td>
                  <td className="py-4 pr-3 text-xs text-[var(--text-muted)]">{e.updatedAt.toLocaleString()}</td>
                  <td className="py-4">
                    <EngagementTableActions
                      engagementId={e.id}
                      hasRenderedLetter={Boolean(e.renderedEngagementLetter?.trim())}
                      consentEmail={e.consentEmail ?? e.client.email}
                      consentEmailStatus={e.consentEmailStatus}
                    />
                  </td>
                </tr>
              ))}
              {engagements.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-[var(--text-muted)]">
                    No engagements yet. Create one from a client record.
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

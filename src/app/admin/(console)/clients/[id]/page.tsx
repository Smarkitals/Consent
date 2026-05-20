import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EngagementStatus,
  getEngagementStatusLabel,
  isPendingStatus,
} from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { ensureAllClientsHaveCodes } from "@/lib/client-code";
import { ensureAllEngagementsHaveCodes } from "@/lib/engagement-code";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { engagementTypeLabel } from "@/lib/engagement-types";
import { ClientEngagementRowActions } from "@/components/admin/client-engagement-row-actions";
import { EditClientForm } from "./edit-client-form";
import { ArchivedBanner } from "@/components/admin/archived-banner";
import { ArchiveClientButton } from "@/components/admin/archive-client-button";
import {
  canArchiveClient,
  isRecordArchived,
} from "@/lib/record-protection";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
import { requireAuthUser } from "@/lib/auth/guards";
import { capabilitiesForRole } from "@/lib/auth/capabilities";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({ params }: { params: { id: string } }) {
  await ensureAllClientsHaveCodes();
  await ensureAllEngagementsHaveCodes();

  const client = await prisma.client.findUnique({
    where: { id: params.id },
    include: {
      engagements: {
        orderBy: { createdAt: "desc" },
        include: {
          agreementTemplate: { select: { templateType: true } },
        },
      },
    },
  });
  if (!client) notFound();

  const caps = capabilitiesForRole((await requireAuthUser()).role);
  const archived = isRecordArchived(client);
  const archiveGate = canArchiveClient(client, client.engagements);

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityType: "Client", entityId: client.id },
        {
          entityType: "ItrEngagement",
          entityId: { in: client.engagements.map((e) => e.id) },
        },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { user: { select: { email: true, fullName: true, name: true } } },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">Client</p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">{client.name}</h1>
          <p className="mt-2 font-mono text-sm text-[var(--accent-forest)]">{client.clientCode}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!archived && caps.engagementsCreate ? (
            <Link href={`/admin/engagements/new?clientId=${client.id}`}>
              <Button variant="forest">Create engagement</Button>
            </Link>
          ) : null}
          {caps.clientsArchive ? (
            <ArchiveClientButton
              clientId={client.id}
              clientCode={client.clientCode}
              canArchive={archiveGate.allowed}
              blockReason={archiveGate.reason}
            />
          ) : null}
        </div>
      </header>

      {archived && client.archivedAt ? (
        <ArchivedBanner
          entityLabel="client"
          archivedAt={client.archivedAt}
          archiveReason={client.archiveReason}
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Master details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">PAN</p>
              <p className="mt-1 font-mono text-[var(--text-charcoal)]">{client.pan ?? "—"}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Email</p>
              <p className="mt-1 text-[var(--text-charcoal)]">{client.email}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Mobile</p>
              <p className="mt-1 text-[var(--text-charcoal)]">{client.phone ?? "—"}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Address</p>
              <p className="mt-1 whitespace-pre-wrap text-[var(--text-charcoal)]">{client.address ?? "—"}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[var(--text-charcoal)]">
            <p>
              <span className="text-[var(--text-muted)]">Engagements:</span> {client.engagements.length}
            </p>
            <p>
              <span className="text-[var(--text-muted)]">Approved:</span>{" "}
              {client.engagements.filter((e) => e.status === EngagementStatus.APPROVED).length}
            </p>
            <p>
              <span className="text-[var(--text-muted)]">Pending consent:</span>{" "}
              {client.engagements.filter((e) => isPendingStatus(e.status)).length}
            </p>
          </CardContent>
        </Card>
      </div>

      <EditClientForm client={client} readOnly={archived || !caps.clientsUpdate} />

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Engagements</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            All consent workflows for this client.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-3 pr-3 font-medium">Engagement ID</th>
                <th className="py-3 pr-3 font-medium">Engagement type</th>
                <th className="py-3 pr-3 font-medium">Status</th>
                <th className="py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {client.engagements.map((e) => {
                const typeLabel =
                  e.engagementKind === "GST"
                    ? engagementTypeLabel("GST")
                    : e.agreementTemplate?.templateType === "GST_ENGAGEMENT"
                      ? engagementTypeLabel("GST")
                      : engagementTypeLabel("ITR");

                return (
                  <tr key={e.id} className="border-b border-[var(--border-soft)]/70 last:border-0">
                    <td className="py-4 pr-3 font-mono text-xs text-[var(--text-charcoal)]">{e.engagementCode}</td>
                    <td className="py-4 pr-3 text-[var(--text-charcoal)]">{typeLabel}</td>
                    <td className="py-4 pr-3 text-[var(--text-charcoal)]">{getEngagementStatusLabel(e.status)}</td>
                    <td className="py-4 text-right">
                      <ClientEngagementRowActions
                        engagementId={e.id}
                        hasRenderedLetter={Boolean(e.renderedEngagementLetter?.trim())}
                        consentEmail={e.consentEmail ?? client.email}
                      />
                    </td>
                  </tr>
                );
              })}
              {client.engagements.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[var(--text-muted)]">
                    No engagements yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Audit timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm">
              {auditLogs.map((log) => (
                <li key={log.id} className="border-b border-[var(--border-soft)]/70 pb-3 last:border-0">
                  <p className="font-medium text-[var(--text-charcoal)]">{labelAuditAction(log.action)}</p>
                  {typeof log.details === "object" &&
                  log.details !== null &&
                  "message" in (log.details as Record<string, unknown>) ? (
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {String((log.details as Record<string, unknown>).message)}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {log.createdAt.toLocaleString()}
                    {log.user?.fullName || log.user?.name
                      ? ` · ${log.user.fullName ?? log.user.name}`
                      : log.user?.email
                        ? ` · ${log.user.email}`
                        : null}
                  </p>
                </li>
              ))}
              {auditLogs.length === 0 ? (
                <li className="text-[var(--text-muted)]">No audit events yet.</li>
              ) : null}
            </ul>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

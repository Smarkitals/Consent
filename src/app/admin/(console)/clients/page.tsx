import Link from "next/link";
import { Suspense } from "react";
import type { Prisma } from "@prisma/client";
import {
  EngagementStatus,
  isPendingStatus,
  normalizeEngagementStatus,
} from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { ensureAllClientsHaveCodes } from "@/lib/client-code";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClientsSearchBar } from "@/components/admin/clients-search-bar";
import { ListViewToggle } from "@/components/admin/list-view-toggle";
import {
  activeClientWhere,
  archivedClientWhere,
  parseArchiveView,
} from "@/lib/record-protection";
import { requireAuthUser } from "@/lib/auth/guards";
import { capabilitiesForRole } from "@/lib/auth/capabilities";

export const dynamic = "force-dynamic";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: { q?: string; view?: string };
}) {
  await ensureAllClientsHaveCodes();
  const caps = capabilitiesForRole((await requireAuthUser()).role);

  const view = parseArchiveView(searchParams.view);
  const q = searchParams.q?.trim();
  const archiveFilter = view === "archived" ? archivedClientWhere() : activeClientWhere();
  const where: Prisma.ClientWhereInput = q
    ? {
        ...archiveFilter,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { pan: { contains: q.toUpperCase(), mode: "insensitive" } },
          { clientCode: { contains: q.toUpperCase(), mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }
    : archiveFilter;

  const clients = await prisma.client.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      engagements: {
        select: {
          status: true,
          approvalStatus: true,
          updatedAt: true,
          consentEmailStatus: true,
        },
      },
    },
  });

  const rows = clients.map((c) => {
    const active = c.engagements.filter(
      (e) => normalizeEngagementStatus(e.status) !== EngagementStatus.APPROVED
    ).length;
    const pending = c.engagements.filter(
      (e) =>
        isPendingStatus(e.status) ||
        (e.approvalStatus === "PENDING" &&
          normalizeEngagementStatus(e.status) !== EngagementStatus.APPROVED)
    ).length;
    const lastActivity = c.engagements.reduce<Date | null>((max, e) => {
      if (!max || e.updatedAt > max) return e.updatedAt;
      return max;
    }, null);

    return {
      id: c.id,
      clientCode: c.clientCode,
      name: c.name,
      pan: c.pan,
      email: c.email,
      phone: c.phone,
      active,
      pending,
      lastActivity,
    };
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">Clients</p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">Client directory</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Universal view for all staff — every client and consent workflow company-wide.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Suspense fallback={null}>
            <ListViewToggle basePath="/admin/clients" />
          </Suspense>
          {view === "active" && caps.clientsCreate ? (
            <Link href="/admin/clients/new">
              <Button variant="forest">New client</Button>
            </Link>
          ) : null}
        </div>
      </header>

      <Suspense fallback={null}>
        <ClientsSearchBar initialQuery={q} />
      </Suspense>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">
            {view === "archived" ? "Archived clients" : "Active clients"}
          </CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            {view === "archived"
              ? q
                ? `Archived results for “${q}”.`
                : "Archived clients — audit and signed records retained."
              : q
                ? `Results for “${q}”.`
                : "Latest 200 active clients by activity."}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-soft)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <th className="py-3 pr-4 font-medium">Client ID</th>
                <th className="py-3 pr-4 font-medium">Client name</th>
                <th className="py-3 pr-4 font-medium">PAN</th>
                <th className="py-3 pr-4 font-medium">Email</th>
                <th className="py-3 pr-4 font-medium">Mobile</th>
                <th className="py-3 pr-4 font-medium">Active</th>
                <th className="py-3 pr-4 font-medium">Pending</th>
                <th className="py-3 pr-4 font-medium">Last activity</th>
                <th className="py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-[var(--border-soft)]/70 last:border-0">
                  <td className="py-4 pr-4 font-mono text-xs text-[var(--text-charcoal)]">{row.clientCode}</td>
                  <td className="py-4 pr-4 font-medium text-[var(--text-charcoal)]">{row.name}</td>
                  <td className="py-4 pr-4 font-mono text-xs text-[var(--text-muted)]">{row.pan ?? "—"}</td>
                  <td className="py-4 pr-4 text-xs text-[var(--text-muted)]">{row.email}</td>
                  <td className="py-4 pr-4 text-[var(--text-charcoal)]">{row.phone ?? "—"}</td>
                  <td className="py-4 pr-4 text-[var(--text-charcoal)]">{row.active}</td>
                  <td className="py-4 pr-4 text-[var(--text-charcoal)]">{row.pending}</td>
                  <td className="py-4 pr-4 text-xs text-[var(--text-muted)]">
                    {row.lastActivity ? row.lastActivity.toLocaleString() : "—"}
                  </td>
                  <td className="py-4">
                    <Link href={`/admin/clients/${row.id}`}>
                      <Button type="button" variant="outline" size="sm" className="border-[var(--border-soft)]">
                        Open
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[var(--text-muted)]">
                    {q ? (
                      <>
                        No clients found for &ldquo;{q}&rdquo;. Try another name or PAN, or{" "}
                        <Link href="/admin/clients/new" className="font-medium text-[var(--accent-forest)] hover:underline">
                          create a new client
                        </Link>
                        .
                      </>
                    ) : (
                      "No clients yet. Create one to start an engagement."
                    )}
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

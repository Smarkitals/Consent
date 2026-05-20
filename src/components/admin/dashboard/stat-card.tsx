import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { WidgetResult } from "@/lib/dashboard/queries";

const SYNCING_COPY = "—";

export function StatCardView({
  label,
  result,
  footer,
}: {
  label: string;
  result: WidgetResult<number>;
  footer: React.ReactNode;
}) {
  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader className="pb-2">
        <CardDescription className="text-[var(--text-muted)]">{label}</CardDescription>
        <CardTitle className="font-serif text-3xl text-[var(--text-charcoal)]">
          {result.ok ? (
            result.data
          ) : (
            <span className="text-base font-sans font-normal text-[var(--text-muted)]">{SYNCING_COPY}</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>{footer}</CardContent>
    </Card>
  );
}

export async function DashboardClientStatCard() {
  const { fetchDashboardClientCount } = await import("@/lib/dashboard/queries");
  const result = await fetchDashboardClientCount();
  return (
    <StatCardView
      label="Clients"
      result={result}
      footer={
        <Link href="/admin/clients" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
          Manage clients
        </Link>
      }
    />
  );
}

export async function DashboardEngagementStatCard() {
  const { fetchDashboardEngagementCount } = await import("@/lib/dashboard/queries");
  const result = await fetchDashboardEngagementCount();
  return (
    <StatCardView
      label="Engagements"
      result={result}
      footer={
        <Link href="/admin/engagements" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
          View all
        </Link>
      }
    />
  );
}

export async function DashboardAwaitingStatCard() {
  const { fetchDashboardAwaitingCount } = await import("@/lib/dashboard/queries");
  const result = await fetchDashboardAwaitingCount();
  return (
    <StatCardView
      label="Sent for consent"
      result={result}
      footer={<p className="text-sm text-[var(--text-muted)]">OTP consent in progress</p>}
    />
  );
}

export async function DashboardApprovedStatCard() {
  const { fetchDashboardApprovedCount } = await import("@/lib/dashboard/queries");
  const result = await fetchDashboardApprovedCount();
  return (
    <StatCardView
      label="Approved"
      result={result}
      footer={<p className="text-sm text-[var(--text-muted)]">Locked records</p>}
    />
  );
}

import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  fetchDashboardApprovedCount,
  fetchDashboardAwaitingCount,
  fetchDashboardClientCount,
  fetchDashboardEngagementCount,
  type WidgetResult,
} from "@/lib/dashboard/queries";

const FAILED_STAT: WidgetResult<number> = { ok: false, data: 0, syncing: true };

const SYNCING_COPY = "Dashboard data syncing…";

type StatConfig = {
  label: string;
  footer: React.ReactNode;
};

function StatCardView({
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

export async function DashboardStatsGrid() {
  const settled = await Promise.allSettled([
    fetchDashboardClientCount(),
    fetchDashboardEngagementCount(),
    fetchDashboardAwaitingCount(),
    fetchDashboardApprovedCount(),
  ]);

  const [clients, engagements, awaiting, approved] = settled.map((r) =>
    r.status === "fulfilled" ? r.value : FAILED_STAT
  );

  const configs: StatConfig[] = [
    {
      label: "Clients",
      footer: (
        <Link href="/admin/clients" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
          Manage clients
        </Link>
      ),
    },
    {
      label: "Engagements",
      footer: (
        <Link href="/admin/engagements" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
          View all
        </Link>
      ),
    },
    {
      label: "Sent for consent",
      footer: <p className="text-sm text-[var(--text-muted)]">OTP consent in progress</p>,
    },
    {
      label: "Approved",
      footer: <p className="text-sm text-[var(--text-muted)]">Locked records</p>,
    },
  ];

  const results = [clients, engagements, awaiting, approved];

  return (
    <>
      {configs.map((cfg, i) => (
        <StatCardView key={cfg.label} label={cfg.label} result={results[i]} footer={cfg.footer} />
      ))}
    </>
  );
}

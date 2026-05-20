import { checkDbHealth, type DbHealthStatus } from "@/lib/db-health";
import { cn } from "@/lib/utils";

const LABELS: Record<DbHealthStatus, string> = {
  connected: "Connected",
  slow: "Slow",
  reconnecting: "Reconnecting",
};

const STYLES: Record<DbHealthStatus, string> = {
  connected: "bg-emerald-50 text-emerald-800 border-emerald-200",
  slow: "bg-amber-50 text-amber-900 border-amber-200",
  reconnecting: "bg-slate-100 text-slate-700 border-slate-200",
};

const DOT: Record<DbHealthStatus, string> = {
  connected: "bg-emerald-500",
  slow: "bg-amber-500",
  reconnecting: "bg-slate-400 animate-pulse",
};

export async function DbStatusIndicator() {
  const health = await checkDbHealth();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        STYLES[health.status]
      )}
      role="status"
      aria-live="polite"
      title={`Database ${LABELS[health.status].toLowerCase()} (${health.latencyMs}ms)`}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT[health.status])} aria-hidden />
      {LABELS[health.status]}
    </div>
  );
}

export function DbStatusIndicatorSkeleton() {
  return (
    <div
      className="inline-flex h-6 w-[5.5rem] animate-pulse rounded-full border border-[var(--border-soft)] bg-white/60"
      aria-hidden
    />
  );
}

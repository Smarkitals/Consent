"use client";

import { useEffect, useState } from "react";
import type { DbHealthStatus } from "@/lib/db-health";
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

const POLL_MS = 30_000;

export function DbStatusPoll({
  initialStatus,
  initialLatencyMs,
}: {
  initialStatus: DbHealthStatus;
  initialLatencyMs: number;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [latencyMs, setLatencyMs] = useState(initialLatencyMs);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const res = await fetch("/api/admin/db-health", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { status: DbHealthStatus; latencyMs: number };
        if (!cancelled) {
          setStatus(data.status);
          setLatencyMs(data.latencyMs);
        }
      } catch {
        if (!cancelled) setStatus("reconnecting");
      }
    }

    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        STYLES[status]
      )}
      role="status"
      aria-live="polite"
      title={`Database ${LABELS[status].toLowerCase()} (${latencyMs}ms)`}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT[status])} aria-hidden />
      {LABELS[status]}
    </div>
  );
}

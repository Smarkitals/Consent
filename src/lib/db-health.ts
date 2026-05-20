import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db/retry";
import { withQueryTimeout, DASHBOARD_QUERY_TIMEOUT_MS } from "@/lib/db/timeout";
import { devLog } from "@/lib/dev-log";

export type DbHealthStatus = "connected" | "slow" | "reconnecting";

export type DbHealthResult = {
  status: DbHealthStatus;
  latencyMs: number;
};

const SLOW_THRESHOLD_MS = 1_500;

/**
 * Lightweight connectivity probe for admin UI and diagnostics.
 */
export async function checkDbHealth(): Promise<DbHealthResult> {
  const started = Date.now();
  let attempt = 0;

  try {
    await withDbRetry(
      () =>
        withQueryTimeout(
          () => prisma.$queryRaw`SELECT 1`,
          DASHBOARD_QUERY_TIMEOUT_MS,
          "db-health"
        ),
      {
        label: "db-health",
        retries: 2,
        onRetry: () => {
          attempt += 1;
        },
      }
    );

    const latencyMs = Date.now() - started;
    const status: DbHealthStatus =
      attempt > 0 ? "reconnecting" : latencyMs > SLOW_THRESHOLD_MS ? "slow" : "connected";

    devLog("[db-health]", { status, latencyMs, attempt });
    return { status, latencyMs };
  } catch {
    const latencyMs = Date.now() - started;
    devLog("[db-health] probe failed", { latencyMs });
    return { status: "reconnecting", latencyMs };
  }
}

import { devError, devLog } from "@/lib/dev-log";
import { QueryTimeoutError, withQueryTimeout, DASHBOARD_QUERY_TIMEOUT_MS } from "@/lib/db/timeout";

const DEFAULT_RETRIES = 3;
const BASE_DELAY_MS = 120;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Prisma / Postgres transient connectivity codes and messages. */
function isRetryableDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code: string }).code) : "";
  const message = error instanceof Error ? error.message : String(error);
  return (
    error instanceof QueryTimeoutError ||
    code === "P1001" ||
    code === "P1002" ||
    code === "P1008" ||
    code === "P1017" ||
    /can't reach database server/i.test(message) ||
    /connection/i.test(message) ||
    /timeout/i.test(message) ||
    /ECONNREFUSED/i.test(message) ||
    /ENOTFOUND/i.test(message)
  );
}

/**
 * Runs a database operation with exponential backoff on transient failures.
 */
export async function withDbRetry<T>(
  fn: () => Promise<T>,
  options?: { retries?: number; label?: string; onRetry?: () => void }
): Promise<T> {
  const retries = options?.retries ?? DEFAULT_RETRIES;
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const canRetry = attempt < retries - 1 && isRetryableDbError(error);
      if (!canRetry) throw error;
      options?.onRetry?.();
      const delay = BASE_DELAY_MS * 2 ** attempt;
      if (options?.label) {
        devLog(`[db:retry] ${options.label} — retry ${attempt + 2}/${retries} in ${delay}ms`);
      }
      await sleep(delay);
    }
  }

  throw lastError;
}

export type DashboardDbQueryOptions = {
  label?: string;
  retries?: number;
  timeoutMs?: number;
};

/**
 * Dashboard Prisma helper: retry + 5s timeout (configurable).
 */
export async function withDashboardDbQuery<T>(
  fn: () => Promise<T>,
  options?: DashboardDbQueryOptions
): Promise<T> {
  const label = options?.label;
  const timeoutMs = options?.timeoutMs ?? DASHBOARD_QUERY_TIMEOUT_MS;
  return withDbRetry(
    () => withQueryTimeout(fn, timeoutMs, label),
    { label, retries: options?.retries }
  );
}

export type SafeDbResult<T> = { ok: true; data: T } | { ok: false; data: T };

/**
 * Executes a query with retry; on failure returns fallback and logs in development only.
 */
export async function safeDbQuery<T>(
  fn: () => Promise<T>,
  fallback: T,
  options?: { label?: string; retries?: number; timeoutMs?: number }
): Promise<SafeDbResult<T>> {
  try {
    const data = await withDashboardDbQuery(fn, {
      label: options?.label,
      retries: options?.retries,
      timeoutMs: options?.timeoutMs,
    });
    return { ok: true, data };
  } catch (error) {
    devError(`[db] ${options?.label ?? "query"} failed`, error);
    return { ok: false, data: fallback };
  }
}

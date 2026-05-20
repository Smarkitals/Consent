/** Default max wait for dashboard / health Prisma operations. */
export const DASHBOARD_QUERY_TIMEOUT_MS = 5_000;

export class QueryTimeoutError extends Error {
  constructor(label?: string) {
    super(label ? `Query timed out: ${label}` : "Query timed out");
    this.name = "QueryTimeoutError";
  }
}

/**
 * Rejects if the promise does not settle within `ms`.
 */
export async function withQueryTimeout<T>(
  fn: () => Promise<T>,
  ms: number = DASHBOARD_QUERY_TIMEOUT_MS,
  label?: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      fn(),
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new QueryTimeoutError(label)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

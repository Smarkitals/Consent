/**
 * Runs once when the Next.js server starts (Node runtime).
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "edge") return;

  const { assertRequiredEnv } = await import("@/lib/env");
  assertRequiredEnv();
}

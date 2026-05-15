/** True when running a local / development build. */
export const isDev = process.env.NODE_ENV === "development";

/** Console logging reserved for development diagnostics. */
export function devLog(...args: unknown[]) {
  if (!isDev) return;
  // eslint-disable-next-line no-console
  console.log(...args);
}

/** Console errors reserved for development diagnostics. */
export function devError(label: string, error: unknown) {
  if (!isDev) return;
  // eslint-disable-next-line no-console
  console.error(label, error);
}

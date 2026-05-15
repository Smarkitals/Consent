import type { AdminAuthStatus, ProfileFetchStatus } from "@/lib/auth/admin-session";

/** Temporary auth diagnostics — visible in development or when NEXT_PUBLIC_ADMIN_AUTH_DEBUG=1 */
export function AuthDebugBanner({
  email,
  role,
  authStatus,
  profileStatus,
  profileError,
}: {
  email: string;
  role: string;
  authStatus: AdminAuthStatus;
  profileStatus: ProfileFetchStatus;
  profileError?: string;
}) {
  const show =
    process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ADMIN_AUTH_DEBUG === "1";
  if (!show) return null;

  return (
    <div
      className="border-b border-amber-200/80 bg-amber-50/90 px-4 py-2 text-xs text-amber-950"
      role="status"
      aria-label="Auth debug"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold uppercase tracking-wide text-amber-800">Auth debug</span>
        <span>
          Email: <span className="font-mono">{email}</span>
        </span>
        <span>Role: {role}</span>
        <span>Auth: {authStatus}</span>
        <span>Profile: {profileStatus}</span>
        {profileError ? <span className="text-red-800">Profile error: {profileError}</span> : null}
      </div>
    </div>
  );
}

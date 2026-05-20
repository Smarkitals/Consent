import { resolveAdminSession } from "@/lib/auth/admin-session";
import { hasPermission, type Permission } from "@/lib/auth/rbac";

export async function requireAdminSession(permission?: Permission) {
  const session = await resolveAdminSession("admin-api");

  if (session.authStatus === "error") {
    return { ok: false as const, status: 401 as const, reason: "session_expired" as const };
  }

  if (session.authStatus !== "authenticated" || !session.supabaseUser) {
    return { ok: false as const, status: 401 as const, reason: "unauthenticated" as const };
  }

  if (!session.profile || session.profile.isFallback) {
    return { ok: false as const, status: 403 as const, reason: "profile_unavailable" as const };
  }

  if (permission && !hasPermission(session.profile.role, permission)) {
    return { ok: false as const, status: 403 as const, reason: "forbidden" as const };
  }

  return { ok: true as const, profile: session.profile };
}

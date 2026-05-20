import { redirect } from "next/navigation";
import type { StaffProfile } from "@/lib/auth/admin-session";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import { hasPermission, type Permission } from "@/lib/auth/rbac";

export type AuthFailureReason = "session_expired" | "profile_unavailable" | "unauthenticated";

function loginRedirect(reason?: AuthFailureReason, nextPath?: string): never {
  const params = new URLSearchParams();
  if (reason) params.set("reason", reason);
  if (nextPath && nextPath.startsWith("/admin") && nextPath !== "/admin/login") {
    params.set("next", nextPath);
  }
  const qs = params.toString();
  redirect(qs ? `/admin/login?${qs}` : "/admin/login");
}

/**
 * Requires Supabase session + Prisma staff profile (no fallback identity for console access).
 */
export async function requireAuthUser(nextPath?: string): Promise<StaffProfile> {
  const session = await resolveAdminSession("requireAuthUser");

  if (session.authStatus === "error") {
    return loginRedirect("session_expired", nextPath);
  }

  if (session.authStatus !== "authenticated" || !session.supabaseUser) {
    return loginRedirect("unauthenticated", nextPath);
  }

  const profile = session.profile;
  if (!profile || profile.isFallback) {
    return loginRedirect("profile_unavailable", nextPath);
  }

  return profile;
}

export async function requirePermission(
  permission: Permission,
  nextPath?: string
): Promise<StaffProfile> {
  const user = await requireAuthUser(nextPath);
  if (!hasPermission(user.role, permission)) {
    redirect("/admin/unauthorized");
  }
  return user;
}

export type ActionDenial = { ok: false; error: string };

export function denyUnless(
  user: StaffProfile,
  permission: Permission,
  message = "You do not have permission to perform this action."
): ActionDenial | null {
  if (!hasPermission(user.role, permission)) {
    return { ok: false as const, error: message };
  }
  return null;
}

import type { StaffProfile } from "@/lib/auth/admin-session";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import {
  denyUnless,
  requireAuthUser,
  requirePermission,
  type ActionDenial,
} from "@/lib/auth/guards";
import { hasPermission, type Permission } from "@/lib/auth/rbac";
import { isDev } from "@/lib/dev-log";

export type StaffUser = StaffProfile;

export { StaffProfile };
export type { Permission, ActionDenial };
export { hasPermission, denyUnless, requireAuthUser, requirePermission };

/**
 * @deprecated Use requireAuthUser or requirePermission for role-aware checks.
 */
export async function getStaffUser(): Promise<StaffUser | null> {
  const session = await resolveAdminSession("getStaffUser");
  if (session.authStatus !== "authenticated" || !session.profile || session.profile.isFallback) {
    return null;
  }
  return session.profile;
}

/**
 * Requires an authenticated staff user with mutation-capable roles (ADMIN or STAFF).
 * VIEWER and unauthenticated callers are rejected.
 */
export async function requireStaffUser(): Promise<StaffUser> {
  const user = await requireAuthUser();
  if (user.role === "VIEWER") {
    if (isDev) {
      throw new Error("Forbidden: VIEWER role cannot perform staff mutations.");
    }
    throw new Error("You do not have permission to perform this action.");
  }
  return user;
}

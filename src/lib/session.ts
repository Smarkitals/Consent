import { resolveAdminSession, type StaffProfile } from "@/lib/auth/admin-session";
import { isDev } from "@/lib/dev-log";

export type StaffUser = StaffProfile;

/** @deprecated Use StaffProfile from @/lib/auth/admin-session */
export type { StaffProfile };

/**
 * Supabase-authenticated user with Prisma staff profile (auto-created when missing).
 */
export async function getStaffUser(): Promise<StaffUser | null> {
  const session = await resolveAdminSession("getStaffUser");
  if (session.authStatus !== "authenticated") return null;
  return session.profile;
}

export async function requireStaffUser(): Promise<StaffUser> {
  const session = await resolveAdminSession("requireStaffUser");
  if (session.authStatus !== "authenticated" || !session.profile) {
    throw new Error("Unauthorized");
  }
  if (session.profile.isFallback) {
    throw new Error(
      isDev
        ? "Staff profile unavailable. Check database connection and try again."
        : "This action is temporarily unavailable. Please try again in a moment."
    );
  }
  return session.profile;
}

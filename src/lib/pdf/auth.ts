import { resolveAdminSession } from "@/lib/auth/admin-session";

export async function requireAdminSession() {
  const session = await resolveAdminSession("pdf-download");
  if (session.authStatus !== "authenticated" || !session.profile) {
    return { ok: false as const, status: 401 as const };
  }
  return { ok: true as const, profile: session.profile };
}

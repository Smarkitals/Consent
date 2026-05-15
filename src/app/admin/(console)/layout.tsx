import { redirect } from "next/navigation";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import { AdminShell } from "@/components/admin-shell";
import { AuthDebugBanner } from "@/components/admin/auth-debug-banner";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const session = await resolveAdminSession("console-layout");

  if (session.authStatus !== "authenticated" || !session.supabaseUser) {
    // eslint-disable-next-line no-console
    console.log("[admin-auth:console-layout] redirect reason: no Supabase session → /admin/login");
    redirect("/admin/login");
  }

  const shellUser = session.profile ?? {
    email: session.supabaseUser.email ?? "unknown",
    role: "STAFF" as const,
    name: null,
  };

  return (
    <>
      <AuthDebugBanner
        email={shellUser.email}
        role={String(shellUser.role)}
        authStatus={session.authStatus}
        profileStatus={session.profileStatus}
        profileError={session.profileError}
      />
      <AdminShell user={shellUser}>{children}</AdminShell>
    </>
  );
}

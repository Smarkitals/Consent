import { redirect } from "next/navigation";
import { resolveAdminSession } from "@/lib/auth/admin-session";
import { AdminShell } from "@/components/admin-shell";
import { devLog } from "@/lib/dev-log";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const session = await resolveAdminSession("console-layout");

  if (session.authStatus !== "authenticated" || !session.supabaseUser) {
    devLog("[admin-auth:console-layout] redirect: no Supabase session → /admin/login");
    redirect("/admin/login");
  }

  const shellUser = session.profile ?? {
    email: session.supabaseUser.email ?? "unknown",
    role: "STAFF" as const,
    name: null,
  };

  return <AdminShell user={shellUser}>{children}</AdminShell>;
}

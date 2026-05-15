import { redirect } from "next/navigation";
import { getStaffUser } from "@/lib/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const user = await getStaffUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") redirect("/admin/dashboard");

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">Administration</p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">Team &amp; roles</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
          Admin-only area. Staff authentication is handled by Supabase; application roles live in your database.
        </p>
      </div>
      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Provisioning</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Create Supabase Auth users (Authentication → Users) and matching Prisma <code className="font-mono text-xs">User</code>{" "}
            rows with the same email. Run <code className="font-mono text-xs">npm run db:seed</code> for an initial admin
            Prisma profile, then add the Supabase user.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-[var(--text-charcoal)]">
          Signed in as <span className="font-medium">{user.email}</span> — role{" "}
          <span className="font-medium">{user.role}</span>
        </CardContent>
      </Card>
    </div>
  );
}

import { requirePermission } from "@/lib/auth/guards";
import { Permission } from "@/lib/auth/rbac";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const user = await requirePermission(Permission.usersManage);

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
            rows with the same email. Assign role <code className="font-mono text-xs">ADMIN</code>,{" "}
            <code className="font-mono text-xs">STAFF</code>, or <code className="font-mono text-xs">VIEWER</code> in the
            database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-[var(--text-charcoal)]">
          <p>
            Signed in as <span className="font-medium">{user.email}</span> — role{" "}
            <span className="font-medium">{user.role}</span>
          </p>
          <ul className="list-inside list-disc text-[var(--text-muted)]">
            <li>
              <strong className="font-medium text-[var(--text-charcoal)]">ADMIN</strong> — users, clients, engagements,
              archives, downloads
            </li>
            <li>
              <strong className="font-medium text-[var(--text-charcoal)]">STAFF</strong> — create clients/engagements,
              send consent, view and export audit
            </li>
            <li>
              <strong className="font-medium text-[var(--text-charcoal)]">VIEWER</strong> — read-only clients and
              engagements; downloads when permitted
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

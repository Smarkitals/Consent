import Link from "next/link";
import { Suspense } from "react";
import type { UserRole } from "@prisma/client";
import {
  LayoutDashboard,
  Users,
  FileText,
  ScrollText,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/sign-out-button";
import { FirmLogo, FirmLogoNav } from "@/components/branding/firm-logo";
import { capabilitiesForRole } from "@/lib/auth/capabilities";
import { canManageUsers, roleLabel } from "@/lib/auth/rbac";
import { isDev } from "@/lib/dev-log";
import { checkDbHealth } from "@/lib/db-health";
import { DbStatusPoll } from "@/components/admin/db-status-poll";
import { DbStatusIndicatorSkeleton } from "@/components/admin/db-status-indicator";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
  adminOnly?: boolean;
};

const nav: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/engagements", label: "Engagements", icon: FileText },
  { href: "/admin/audit", label: "Audit trail", icon: ScrollText },
  { href: "/admin/team", label: "Team (admin)", icon: UserCog, adminOnly: true },
  { href: "/verify", label: "Public verify", icon: ShieldCheck, external: true },
];

export function AdminShell({
  user,
  children,
}: {
  user: { email: string; role: UserRole; name: string | null };
  children: React.ReactNode;
}) {
  const caps = capabilitiesForRole(user.role);
  const items = nav.filter((item) => {
    if (item.adminOnly) return canManageUsers(user.role);
    if (item.href === "/admin/audit") return caps.auditView;
    return true;
  });
  const displayName = user.name?.trim() || user.email;

  return (
    <div className="min-h-screen bg-[var(--surface-muted)]">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--border-soft)] bg-[var(--surface-ivory)] md:flex">
          <div className="px-6 py-8">
            <FirmLogo maxWidth={140} showLabel={false} tagline={null} className="px-1" />
            <div className="my-5 h-px w-full bg-[var(--border-soft)]" aria-hidden />
            <h2 className="font-serif text-lg font-medium text-[var(--text-charcoal)]">Consent console</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">Income tax return — client consent</p>
          </div>
          <nav className="flex flex-1 flex-col gap-0.5 px-3">
            {items.map((item) => {
              const Icon = item.icon;
              const className = cn(
                "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-[var(--text-charcoal)] transition hover:bg-white/80"
              );
              return item.external ? (
                <Link key={item.href} href={item.href} className={className} target="_blank" rel="noreferrer">
                  <Icon className="h-4 w-4 text-[var(--accent-forest)]" />
                  {item.label}
                </Link>
              ) : (
                <Link key={item.href} href={item.href} className={className}>
                  <Icon className="h-4 w-4 text-[var(--accent-forest)]" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto border-t border-[var(--border-soft)] p-4">
            <div className="rounded-lg border border-[var(--border-soft)] bg-white/70 p-3 text-xs text-[var(--text-muted)]">
              <div className="font-medium text-[var(--text-charcoal)]">{user.email}</div>
              <div className="mt-1">Role: {roleLabel(user.role)}</div>
              <div className="mt-3">
                <SignOutButton className="w-full border-[var(--border-soft)]" />
              </div>
            </div>
          </div>
        </aside>
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
              <div className="min-w-0 md:hidden">
                <FirmLogoNav />
              </div>
              <div className="hidden min-w-0 md:block">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-forest)]">
                  Admin console
                </p>
                <p className="truncate text-sm font-medium text-[var(--text-charcoal)]">{displayName}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {isDev ? (
                  <Suspense fallback={<DbStatusIndicatorSkeleton />}>
                    <DbStatusHeaderBadge />
                  </Suspense>
                ) : null}
                <span className="hidden text-xs text-[var(--text-muted)] sm:inline">{roleLabel(user.role)}</span>
                <SignOutButton className="border-[var(--border-soft)]" />
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto border-t border-[var(--border-soft)]/60 px-2 pb-3 pt-2 md:hidden">
              {items
                .filter((n) => !n.external)
                .map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="whitespace-nowrap rounded-full border border-[var(--border-soft)] bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--text-charcoal)]"
                  >
                    {item.label}
                  </Link>
                ))}
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-10">{children}</main>
        </div>
      </div>
    </div>
  );
}

async function DbStatusHeaderBadge() {
  const health = await checkDbHealth();
  return <DbStatusPoll initialStatus={health.status} initialLatencyMs={health.latencyMs} />;
}

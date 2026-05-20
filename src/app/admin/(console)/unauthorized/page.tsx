import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireAuthUser } from "@/lib/auth/guards";
import { roleLabel } from "@/lib/auth/rbac";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Access denied — Smarkitals Consent" };
export const dynamic = "force-dynamic";

export default async function UnauthorizedPage() {
  const user = await requireAuthUser();

  return (
    <div className="mx-auto max-w-lg space-y-6 py-4">
      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-800">
            <ShieldAlert className="h-5 w-5" aria-hidden />
          </div>
          <CardTitle className="font-serif text-2xl text-[var(--text-charcoal)]">Access not permitted</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Signed in as <span className="font-medium text-[var(--text-charcoal)]">{user.email}</span> (
            {roleLabel(user.role)}). This area requires a higher permission level.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link href="/admin/dashboard">
            <Button variant="forest">Back to dashboard</Button>
          </Link>
          <Link href="/admin/clients">
            <Button variant="outline" className="border-[var(--border-soft)]">
              View clients
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

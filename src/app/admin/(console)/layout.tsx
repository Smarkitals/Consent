import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAuthUser } from "@/lib/auth/guards";
import { pageAccessDenied } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminConsoleLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAuthUser();
  const pathname = headers().get("x-pathname") ?? "";

  if (pageAccessDenied(pathname, user.role)) {
    redirect("/admin/unauthorized");
  }

  return <AdminShell user={user}>{children}</AdminShell>;
}

import { redirect } from "next/navigation";
import { getSupabaseAuthUser } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const supabaseUser = await getSupabaseAuthUser();
  if (supabaseUser) {
    // eslint-disable-next-line no-console
    console.log("[admin-auth:admin-index] redirect reason: session exists → /admin/dashboard");
    redirect("/admin/dashboard");
  }
  // eslint-disable-next-line no-console
  console.log("[admin-auth:admin-index] redirect reason: no session → /admin/login");
  redirect("/admin/login");
}

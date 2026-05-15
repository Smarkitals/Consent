import { redirect } from "next/navigation";
import { getSupabaseAuthUser } from "@/lib/auth/admin-session";
import { devLog } from "@/lib/dev-log";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const supabaseUser = await getSupabaseAuthUser();
  if (supabaseUser) {
    devLog("[admin-auth:admin-index] redirect: session exists → /admin/dashboard");
    redirect("/admin/dashboard");
  }
  devLog("[admin-auth:admin-index] redirect: no session → /admin/login");
  redirect("/admin/login");
}

import { redirect } from "next/navigation";
import { getSupabaseAuthUser } from "@/lib/auth/admin-session";
import { devLog } from "@/lib/dev-log";
import { FirmLogo } from "@/components/branding/firm-logo";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Staff sign in",
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const supabaseUser = await getSupabaseAuthUser();

  if (supabaseUser) {
    const next =
      searchParams.next &&
      searchParams.next.startsWith("/admin") &&
      searchParams.next !== "/admin/login"
        ? searchParams.next
        : "/admin/dashboard";
    devLog("[admin-auth:login-page] redirect: existing session →", next);
    redirect(next);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-ivory)] px-4 py-14">
      <div className="mb-10 max-w-md text-center">
        <div className="flex justify-center">
          <FirmLogo maxWidth={180} />
        </div>
        <div className="mx-auto mt-8 h-px max-w-[200px] bg-[var(--border-soft)]" aria-hidden />
        <h1 className="mt-8 font-serif text-3xl font-medium tracking-tight text-[var(--text-charcoal)]">
          Consent console
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          Authorized staff only. Sign in with your Supabase credentials. Your profile is created automatically on first
          sign-in.
        </p>
      </div>
      <LoginForm nextPath={searchParams.next} />
    </div>
  );
}

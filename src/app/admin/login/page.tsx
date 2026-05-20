import { redirect } from "next/navigation";
import { getSupabaseAuthUser } from "@/lib/auth/admin-session";
import { devLog } from "@/lib/dev-log";
import { FirmLogo } from "@/components/branding/firm-logo";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Staff sign in",
};

export const dynamic = "force-dynamic";

const REASON_MESSAGES: Record<string, string> = {
  session_expired: "Your session has expired. Sign in again to continue.",
  profile_unavailable:
    "Your account is signed in but no staff profile is linked. Contact an administrator to provision your access.",
  unauthenticated: "Sign in to access the admin console.",
  config_error: "Authentication is not configured. Contact your administrator.",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: { next?: string; reason?: string };
}) {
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

  const notice =
    searchParams.reason && REASON_MESSAGES[searchParams.reason]
      ? REASON_MESSAGES[searchParams.reason]
      : null;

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
          Authorized staff only. Sign in with your Supabase credentials.
        </p>
      </div>
      {notice ? (
        <p
          className="mb-6 max-w-md rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-3 text-center text-sm text-amber-950"
          role="status"
        >
          {notice}
        </p>
      ) : null}
      <LoginForm nextPath={searchParams.next} />
    </div>
  );
}

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieRow = { name: string; value: string; options: CookieOptions };

function copySupabaseCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach(({ name, value }) => {
    to.cookies.set(name, value);
  });
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/login") {
    const target = request.nextUrl.clone();
    target.pathname = "/admin/login";
    return NextResponse.redirect(target);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    console.error("[admin-auth:middleware] missing Supabase env — skipping session refresh");
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieRow[]) {
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAdminLogin = path === "/admin/login";
  const isAdminRoot = path === "/admin";
  const isProtectedAdmin = path.startsWith("/admin") && !isAdminLogin && !isAdminRoot;

  // eslint-disable-next-line no-console
  console.log("[admin-auth:middleware]", {
    path,
    authSession: authError ? "error" : user ? "authenticated" : "unauthenticated",
    email: user?.email ?? null,
    authError: authError?.message ?? null,
  });

  if ((isAdminLogin || isAdminRoot) && user) {
    // eslint-disable-next-line no-console
    console.log("[admin-auth:middleware] redirect reason: session exists on login/root → /admin/dashboard");
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/dashboard";
    redirectUrl.search = "";
    const redirectResponse = NextResponse.redirect(redirectUrl);
    copySupabaseCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  if (isProtectedAdmin && !user) {
    // eslint-disable-next-line no-console
    console.log("[admin-auth:middleware] redirect reason: no session on protected route → /admin/login");
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/login";
    const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (next && next !== "/admin/login") {
      redirectUrl.searchParams.set("next", next);
    }
    const redirectResponse = NextResponse.redirect(redirectUrl);
    copySupabaseCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/login"],
};

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { devLog } from "@/lib/dev-log";

type CookieRow = { name: string; value: string; options: CookieOptions };

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login", "/admin/unauthorized"]);

function copySupabaseCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach(({ name, value }) => {
    to.cookies.set(name, value);
  });
}

function withPathnameHeader(request: NextRequest, response: NextResponse, pathname: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  const next = NextResponse.next({
    request: { headers: requestHeaders },
  });
  copySupabaseCookies(response, next);
  return next;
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

  const path = request.nextUrl.pathname;
  const isAdminArea = path === "/admin" || path.startsWith("/admin/");
  const isAdminApi = path.startsWith("/api/admin/");

  if (!isAdminArea && !isAdminApi) {
    return supabaseResponse;
  }

  if (!supabaseUrl || !anonKey) {
    console.error("[admin-auth:middleware] missing Supabase env — skipping session refresh");
    if (isAdminArea && !PUBLIC_ADMIN_PATHS.has(path)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/admin/login";
      redirectUrl.searchParams.set("reason", "config_error");
      return NextResponse.redirect(redirectUrl);
    }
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

  const isAdminLogin = path === "/admin/login";
  const isAdminRoot = path === "/admin";
  const isPublicAdmin = PUBLIC_ADMIN_PATHS.has(path);
  const isProtectedAdmin = isAdminArea && !isPublicAdmin;
  const isProtectedApi = isAdminApi;

  devLog("[admin-auth:middleware]", {
    path,
    authSession: authError ? "error" : user ? "authenticated" : "unauthenticated",
    email: user?.email ?? null,
    authError: authError?.message ?? null,
  });

  if ((isAdminLogin || isAdminRoot) && user && !authError) {
    devLog("[admin-auth:middleware] redirect: session exists on login/root → /admin/dashboard");
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/dashboard";
    redirectUrl.search = "";
    const redirectResponse = NextResponse.redirect(redirectUrl);
    copySupabaseCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  const sessionInvalid = Boolean(authError) || !user;

  if (isProtectedAdmin && sessionInvalid) {
    devLog("[admin-auth:middleware] redirect: no valid session on protected route → /admin/login");
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/admin/login";
    if (authError) {
      redirectUrl.searchParams.set("reason", "session_expired");
    }
    const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
    if (next && next !== "/admin/login") {
      redirectUrl.searchParams.set("next", next);
    }
    const redirectResponse = NextResponse.redirect(redirectUrl);
    copySupabaseCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  if (isProtectedApi && sessionInvalid) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  if (isProtectedAdmin || (isPublicAdmin && path === "/admin/unauthorized")) {
    return withPathnameHeader(request, supabaseResponse, path);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*", "/login"],
};

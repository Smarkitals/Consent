import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { User, UserRole } from "@prisma/client";
import { UserRole as UserRoleEnum } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveEmployeeIdentity } from "@/lib/employee-identity";
import { devError, devLog, isDev } from "@/lib/dev-log";

export type StaffProfile = Pick<User, "id" | "email" | "name" | "fullName" | "designation" | "role"> & {
  authUserId: string | null;
  supabaseUserId: string;
  /** True when Prisma profile is unavailable; UI still renders with Supabase identity. */
  isFallback?: boolean;
};

export type AdminAuthStatus = "authenticated" | "unauthenticated" | "error";
export type ProfileFetchStatus = "found" | "created" | "missing" | "error";

export type AdminSession = {
  authStatus: AdminAuthStatus;
  profileStatus: ProfileFetchStatus;
  supabaseUser: SupabaseUser | null;
  profile: StaffProfile | null;
  authError?: string;
  profileError?: string;
};

function logAdminAuth(label: string, payload: Record<string, unknown>) {
  devLog(`[admin-auth:${label}]`, payload);
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function displayNameFromSupabase(user: SupabaseUser, email: string) {
  const meta = user.user_metadata ?? {};
  const fromMeta =
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.fullName === "string" && meta.fullName) ||
    (typeof meta.name === "string" && meta.name) ||
    null;
  return fromMeta ?? email.split("@")[0];
}

function toStaffProfile(
  db: Pick<User, "id" | "email" | "name" | "fullName" | "designation" | "role" | "authUserId">,
  supabaseUserId: string
): StaffProfile {
  const fullName = db.fullName?.trim() || db.name?.trim() || null;
  return {
    id: db.id,
    email: db.email,
    name: fullName,
    fullName,
    designation: db.designation,
    role: db.role as UserRole,
    authUserId: db.authUserId,
    supabaseUserId,
  };
}

function fallbackProfile(supabaseUser: SupabaseUser): StaffProfile {
  const email = normalizeEmail(supabaseUser.email ?? "unknown@local");
  const displayName = displayNameFromSupabase(supabaseUser, email);
  const base: StaffProfile = {
    id: "fallback",
    email,
    name: displayName,
    fullName: displayName,
    designation: null,
    role: UserRoleEnum.STAFF,
    authUserId: supabaseUser.id,
    supabaseUserId: supabaseUser.id,
    isFallback: true,
  };
  const identity = resolveEmployeeIdentity(base);
  return {
    ...base,
    name: identity.employeeName,
    fullName: identity.employeeName,
    designation: identity.employeeDesignation,
  };
}

async function findStaffProfile(supabaseUser: SupabaseUser) {
  const email = normalizeEmail(supabaseUser.email!);
  return prisma.user.findFirst({
    where: {
      OR: [{ email }, { authUserId: supabaseUser.id }],
    },
    select: {
      id: true,
      email: true,
      name: true,
      fullName: true,
      designation: true,
      role: true,
      authUserId: true,
    },
  });
}

async function ensureStaffProfile(supabaseUser: SupabaseUser): Promise<{ profile: StaffProfile; status: "found" | "created" }> {
  const email = normalizeEmail(supabaseUser.email!);
  const fullName = displayNameFromSupabase(supabaseUser, email);
  const existing = await findStaffProfile(supabaseUser);

  if (existing) {
    if (!existing.authUserId || existing.email !== email || !existing.fullName) {
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          authUserId: supabaseUser.id,
          email,
          name: existing.name ?? fullName,
          fullName: existing.fullName ?? fullName,
        },
        select: {
      id: true,
      email: true,
      name: true,
      fullName: true,
      designation: true,
      role: true,
      authUserId: true,
    },
      });
      return { profile: toStaffProfile(updated, supabaseUser.id), status: "found" };
    }
    return { profile: toStaffProfile(existing, supabaseUser.id), status: "found" };
  }

  const userCount = await prisma.user.count();
  const role = userCount === 0 ? UserRoleEnum.ADMIN : UserRoleEnum.STAFF;

  const created = await prisma.user.create({
    data: {
      authUserId: supabaseUser.id,
      email,
      name: fullName,
      fullName,
      role,
      passwordHash: null,
    },
    select: {
      id: true,
      email: true,
      name: true,
      fullName: true,
      designation: true,
      role: true,
      authUserId: true,
    },
  });

  logAdminAuth("profile", {
    event: "auto-created",
    email,
    role,
    authUserId: supabaseUser.id,
  });

  return { profile: toStaffProfile(created, supabaseUser.id), status: "created" };
}

/**
 * Resolves Supabase session + Prisma staff profile (auto-provisions profile when missing).
 */
export async function resolveAdminSession(logLabel = "resolve"): Promise<AdminSession> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const authStatus: AdminAuthStatus = error ? "error" : user ? "authenticated" : "unauthenticated";

  logAdminAuth(logLabel, {
    authSession: authStatus,
    supabaseUserId: user?.id ?? null,
    email: user?.email ?? null,
    authError: error?.message ?? null,
  });

  if (error || !user?.email) {
    return {
      authStatus,
      profileStatus: "missing",
      supabaseUser: user ?? null,
      profile: null,
      authError: error?.message,
    };
  }

  try {
    const { profile, status } = await ensureStaffProfile(user);
    logAdminAuth(logLabel, {
      profileFetchStatus: status,
      profileId: profile.id,
      role: profile.role,
      email: profile.email,
    });
    return {
      authStatus: "authenticated",
      profileStatus: status,
      supabaseUser: user,
      profile,
    };
  } catch (profileError) {
    const message = profileError instanceof Error ? profileError.message : "Profile fetch failed";
    devError(`[admin-auth:${logLabel}] profile fetch failed`, profileError);
    logAdminAuth(logLabel, {
      profileFetchStatus: "error",
      profileError: message,
      productionPolicy: isDev ? "fallback profile for dev UI" : "no profile — access denied",
    });
    if (isDev) {
      return {
        authStatus: "authenticated",
        profileStatus: "error",
        supabaseUser: user,
        profile: fallbackProfile(user),
        profileError: message,
      };
    }
    return {
      authStatus: "authenticated",
      profileStatus: "error",
      supabaseUser: user,
      profile: null,
      profileError: message,
    };
  }
}

export async function getSupabaseAuthUser() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) {
    logAdminAuth("getSupabaseAuthUser", { authSession: "error", authError: error.message });
    return null;
  }
  logAdminAuth("getSupabaseAuthUser", {
    authSession: user ? "authenticated" : "unauthenticated",
    email: user?.email ?? null,
  });
  return user;
}

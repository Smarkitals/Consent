import type { UserRole } from "@prisma/client";

/** Fine-grained permissions mapped to roles (production RBAC). */
export const Permission = {
  usersManage: "users:manage",
  clientsView: "clients:view",
  clientsCreate: "clients:create",
  clientsUpdate: "clients:update",
  clientsArchive: "clients:archive",
  engagementsView: "engagements:view",
  engagementsCreate: "engagements:create",
  engagementsUpdate: "engagements:update",
  engagementsSend: "engagements:send",
  engagementsRevoke: "engagements:revoke",
  engagementsReplace: "engagements:replace",
  engagementsArchive: "engagements:archive",
  auditView: "audit:view",
  auditExport: "audit:export",
  documentsDownload: "documents:download",
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  ADMIN: new Set(Object.values(Permission)),
  STAFF: new Set([
    Permission.clientsView,
    Permission.clientsCreate,
    Permission.clientsUpdate,
    Permission.engagementsView,
    Permission.engagementsCreate,
    Permission.engagementsUpdate,
    Permission.engagementsSend,
    Permission.auditView,
    Permission.documentsDownload,
  ]),
  VIEWER: new Set([Permission.clientsView, Permission.engagementsView, Permission.auditView]),
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function canManageUsers(role: UserRole): boolean {
  return hasPermission(role, Permission.usersManage);
}

export function canMutateClients(role: UserRole): boolean {
  return hasPermission(role, Permission.clientsCreate) || hasPermission(role, Permission.clientsUpdate);
}

export function canMutateEngagements(role: UserRole): boolean {
  return (
    hasPermission(role, Permission.engagementsCreate) ||
    hasPermission(role, Permission.engagementsUpdate) ||
    hasPermission(role, Permission.engagementsSend)
  );
}

/** Route-level access for authenticated console pages. */
export function pageAccessDenied(pathname: string, role: UserRole): boolean {
  if (pathname.startsWith("/admin/unauthorized")) return false;

  if (pathname.startsWith("/admin/team")) {
    return !canManageUsers(role);
  }
  if (pathname.startsWith("/admin/clients/new")) {
    return !hasPermission(role, Permission.clientsCreate);
  }
  if (pathname.startsWith("/admin/engagements/new")) {
    return !hasPermission(role, Permission.engagementsCreate);
  }

  if (pathname.startsWith("/admin/clients") || pathname.startsWith("/admin/engagements")) {
    return !hasPermission(role, Permission.clientsView) && !hasPermission(role, Permission.engagementsView);
  }
  if (pathname.startsWith("/admin/audit")) {
    return !hasPermission(role, Permission.auditView);
  }

  return false;
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "STAFF":
      return "Staff";
    case "VIEWER":
      return "Viewer";
    default:
      return role;
  }
}

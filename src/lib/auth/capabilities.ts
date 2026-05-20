import type { UserRole } from "@prisma/client";
import { hasPermission, Permission } from "@/lib/auth/rbac";

/** UI and server-side capability flags derived from role. */
export function capabilitiesForRole(role: UserRole) {
  return {
    manageUsers: hasPermission(role, Permission.usersManage),
    clientsView: hasPermission(role, Permission.clientsView),
    clientsCreate: hasPermission(role, Permission.clientsCreate),
    clientsUpdate: hasPermission(role, Permission.clientsUpdate),
    clientsArchive: hasPermission(role, Permission.clientsArchive),
    engagementsView: hasPermission(role, Permission.engagementsView),
    engagementsCreate: hasPermission(role, Permission.engagementsCreate),
    engagementsUpdate: hasPermission(role, Permission.engagementsUpdate),
    engagementsSend: hasPermission(role, Permission.engagementsSend),
    engagementsRevoke: hasPermission(role, Permission.engagementsRevoke),
    engagementsReplace: hasPermission(role, Permission.engagementsReplace),
    engagementsArchive: hasPermission(role, Permission.engagementsArchive),
    auditView: hasPermission(role, Permission.auditView),
    auditExport: hasPermission(role, Permission.auditExport),
    documentsDownload: hasPermission(role, Permission.documentsDownload),
    /** Any mutation on clients or engagements (create, edit, send, archive, revoke). */
    canMutateRecords:
      hasPermission(role, Permission.clientsCreate) ||
      hasPermission(role, Permission.clientsUpdate) ||
      hasPermission(role, Permission.engagementsCreate) ||
      hasPermission(role, Permission.engagementsUpdate) ||
      hasPermission(role, Permission.engagementsSend),
  };
}

export type RoleCapabilities = ReturnType<typeof capabilitiesForRole>;

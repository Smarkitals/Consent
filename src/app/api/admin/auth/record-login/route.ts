import { headers } from "next/headers";
import { writeAuditLog, headersToAuditContext } from "@/lib/audit";
import { AuditEventType } from "@/lib/audit-events";
import { requireAdminSession } from "@/lib/pdf/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireAdminSession();
  if (!auth.ok) return new Response("Unauthorized", { status: auth.status });

  const h = headers();
  const ctx = {
    ...headersToAuditContext(h),
    userId: auth.profile.id,
    performedByEmail: auth.profile.email,
  };

  await writeAuditLog(
    {
      eventType: AuditEventType.USER_LOGIN,
      entityType: "User",
      entityId: auth.profile.id,
      metadata: { email: auth.profile.email, role: auth.profile.role },
      performedByEmail: auth.profile.email,
    },
    ctx
  );

  return Response.json({ ok: true });
}

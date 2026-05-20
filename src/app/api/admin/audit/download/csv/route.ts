import { Permission } from "@/lib/auth/rbac";
import { requireAdminSession } from "@/lib/pdf/auth";
import { auditRowsToCsv, loadAuditExportRows } from "@/lib/audit-export";
import { parseAuditFilters } from "@/lib/audit-query";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminSession(Permission.auditExport);
  if (!auth.ok) return new Response(auth.status === 403 ? "Forbidden" : "Unauthorized", { status: auth.status });

  const url = new URL(request.url);
  const filters = parseAuditFilters(Object.fromEntries(url.searchParams.entries()));
  const rows = await loadAuditExportRows({ ...filters, limit: 5000 });
  const csv = auditRowsToCsv(rows);
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-trail-${stamp}.csv"`,
    },
  });
}

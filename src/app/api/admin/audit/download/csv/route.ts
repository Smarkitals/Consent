import { requireAdminSession } from "@/lib/pdf/auth";
import { auditRowsToCsv, loadAuditExportRows } from "@/lib/audit-export";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return new Response("Unauthorized", { status: auth.status });

  const rows = await loadAuditExportRows();
  const csv = auditRowsToCsv(rows);
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-trail-${stamp}.csv"`,
    },
  });
}

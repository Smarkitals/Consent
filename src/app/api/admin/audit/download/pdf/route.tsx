import { renderToBuffer } from "@react-pdf/renderer";
import { Permission } from "@/lib/auth/rbac";
import { requireAdminSession } from "@/lib/pdf/auth";
import { loadAuditExportRows } from "@/lib/audit-export";
import { parseAuditFilters } from "@/lib/audit-query";
import { AdminAuditExportPdfDocument } from "@/lib/pdf/documents/admin-audit-export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminSession(Permission.auditExport);
  if (!auth.ok) return new Response(auth.status === 403 ? "Forbidden" : "Unauthorized", { status: auth.status });

  const url = new URL(request.url);
  const filters = parseAuditFilters(Object.fromEntries(url.searchParams.entries()));
  const rows = await loadAuditExportRows({ ...filters, limit: 5000 });
  const generatedAt = new Date();
  const buffer = await renderToBuffer(
    <AdminAuditExportPdfDocument rows={rows} generatedAt={generatedAt} />
  );
  const stamp = generatedAt.toISOString().slice(0, 10);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="audit-trail-${stamp}.pdf"`,
    },
  });
}

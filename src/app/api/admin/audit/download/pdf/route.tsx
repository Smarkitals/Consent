import { renderToBuffer } from "@react-pdf/renderer";
import { requireAdminSession } from "@/lib/pdf/auth";
import { loadAuditExportRows } from "@/lib/audit-export";
import { AdminAuditExportPdfDocument } from "@/lib/pdf/documents/admin-audit-export";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) return new Response("Unauthorized", { status: auth.status });

  const rows = await loadAuditExportRows();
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

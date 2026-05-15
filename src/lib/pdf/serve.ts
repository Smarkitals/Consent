import { headers } from "next/headers";
import { writeAuditLog, headersToAuditContext } from "@/lib/audit";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { pdfFilename } from "@/lib/pdf/bundle";
import { renderEngagementPdf, pdfTypeToAuditSuffix, type PdfDocumentType } from "@/lib/pdf/render";

const FILENAME_SUFFIX: Record<PdfDocumentType, string> = {
  agreement: "signed-agreement",
  acknowledgement: "consent-certificate",
  declarations: "declarations",
  "audit-trail": "audit-trail",
};

export async function serveEngagementPdf(
  bundle: PdfEngagementBundle,
  type: PdfDocumentType,
  actor: "admin" | "client",
  userId?: string | null
): Promise<Response> {
  const generatedAt = new Date();
  const buffer = await renderEngagementPdf(type, bundle);
  const suffix = pdfTypeToAuditSuffix(type);
  const h = headers();
  const auditCtx = {
    ...headersToAuditContext(h),
    userId: userId ?? undefined,
  };

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: bundle.engagement.id,
      action: `PDF_GENERATED_${suffix}`,
      details: { documentType: type, generatedAt: generatedAt.toISOString(), actor },
    },
    auditCtx
  );

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: bundle.engagement.id,
      action: `PDF_DOWNLOADED_${suffix}`,
      details: {
        documentType: type,
        generatedAt: generatedAt.toISOString(),
        downloadedAt: new Date().toISOString(),
        actor,
      },
    },
    auditCtx
  );

  const filename = pdfFilename(bundle, FILENAME_SUFFIX[type]);

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

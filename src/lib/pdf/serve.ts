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

export type PdfDownloadActor = {
  kind: "admin" | "client";
  userId?: string | null;
  downloadedBy: string;
};

export async function serveEngagementPdf(
  bundle: PdfEngagementBundle,
  type: PdfDocumentType,
  actor: PdfDownloadActor
): Promise<Response> {
  const generatedAt = new Date();
  const downloadedAt = new Date();
  const buffer = await renderEngagementPdf(type, bundle, generatedAt);
  const suffix = pdfTypeToAuditSuffix(type);
  const h = headers();
  const auditCtx = {
    ...headersToAuditContext(h),
    userId: actor.userId ?? undefined,
  };

  await writeAuditLog(
    {
      eventType: `PDF_DOWNLOADED_${suffix}`,
      entityType: "ItrEngagement",
      entityId: bundle.engagement.id,
      clientId: bundle.client.id,
      engagementId: bundle.engagement.id,
      metadata: {
        documentType: type,
        downloadedAt: downloadedAt.toISOString(),
        generatedAt: generatedAt.toISOString(),
        downloadedBy: actor.downloadedBy,
        actorKind: actor.kind,
        engagementCode: bundle.engagement.engagementCode,
        clientCode: bundle.client.clientCode,
        ipAddress: auditCtx.ipAddress ?? null,
        userAgent: auditCtx.userAgent ?? null,
      },
      performedByEmail: actor.kind === "admin" ? actor.downloadedBy : undefined,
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

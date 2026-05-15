import { renderToBuffer } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { AgreementPdfDocument } from "@/lib/pdf/documents/agreement";
import { AcknowledgementPdfDocument } from "@/lib/pdf/documents/acknowledgement";
import { DeclarationsPdfDocument } from "@/lib/pdf/documents/declarations";
import { AuditTrailPdfDocument } from "@/lib/pdf/documents/audit-trail";

export type PdfDocumentType = "agreement" | "acknowledgement" | "declarations" | "audit-trail";

export async function renderEngagementPdf(
  type: PdfDocumentType,
  bundle: PdfEngagementBundle
): Promise<Buffer> {
  const generatedAt = new Date();

  const doc =
    type === "agreement" ? (
      <AgreementPdfDocument bundle={bundle} generatedAt={generatedAt} />
    ) : type === "acknowledgement" ? (
      <AcknowledgementPdfDocument bundle={bundle} generatedAt={generatedAt} />
    ) : type === "declarations" ? (
      <DeclarationsPdfDocument bundle={bundle} generatedAt={generatedAt} />
    ) : (
      <AuditTrailPdfDocument bundle={bundle} generatedAt={generatedAt} />
    );

  const buffer = await renderToBuffer(doc);
  return Buffer.from(buffer);
}

export function pdfTypeToAuditSuffix(type: PdfDocumentType): string {
  switch (type) {
    case "agreement":
      return "AGREEMENT";
    case "acknowledgement":
      return "ACKNOWLEDGEMENT";
    case "declarations":
      return "DECLARATIONS";
    case "audit-trail":
      return "AUDIT_TRAIL";
  }
}

import { loadPdfBundleForAdmin, loadPdfBundleForClient } from "@/lib/pdf/bundle";
import { requireAdminSession } from "@/lib/pdf/auth";
import type { PdfDocumentType } from "@/lib/pdf/render";
import { serveEngagementPdf } from "@/lib/pdf/serve";

export async function handleAdminPdfDownload(engagementId: string, type: PdfDocumentType) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return new Response("Unauthorized", { status: auth.status });
  }

  const bundle = await loadPdfBundleForAdmin(engagementId);
  if (!bundle) {
    return new Response("Engagement not found or not yet approved.", { status: 404 });
  }

  return serveEngagementPdf(bundle, type, "admin", auth.profile.id);
}

export async function handleClientPdfDownload(
  rawToken: string,
  type: Extract<PdfDocumentType, "agreement" | "acknowledgement">
) {
  const bundle = await loadPdfBundleForClient(rawToken);
  if (!bundle) {
    return new Response("Invalid link or consent not yet recorded.", { status: 403 });
  }

  return serveEngagementPdf(bundle, type, "client");
}

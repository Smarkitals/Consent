import { loadPdfBundleForAdmin, loadPdfBundleForClient } from "@/lib/pdf/bundle";
import { Permission } from "@/lib/auth/rbac";
import { requireAdminSession } from "@/lib/pdf/auth";
import type { PdfDocumentType } from "@/lib/pdf/render";
import { serveEngagementPdf } from "@/lib/pdf/serve";

export async function handleAdminPdfDownload(engagementId: string, type: PdfDocumentType) {
  const auth = await requireAdminSession(Permission.documentsDownload);
  if (!auth.ok) {
    return new Response(auth.status === 403 ? "Forbidden" : "Unauthorized", { status: auth.status });
  }

  const bundle = await loadPdfBundleForAdmin(engagementId);
  if (!bundle) {
    return new Response("Engagement not found or not yet approved.", { status: 404 });
  }

  const downloadedBy =
    auth.profile.fullName?.trim() ||
    auth.profile.name?.trim() ||
    auth.profile.email ||
    auth.profile.id;

  return serveEngagementPdf(bundle, type, {
    kind: "admin",
    userId: auth.profile.id,
    downloadedBy,
  });
}

export async function handleClientPdfDownload(
  rawToken: string,
  type: Extract<PdfDocumentType, "agreement" | "acknowledgement">
) {
  const bundle = await loadPdfBundleForClient(rawToken);
  if (!bundle) {
    return new Response("Invalid link or consent not yet recorded.", { status: 403 });
  }

  return serveEngagementPdf(bundle, type, {
    kind: "client",
    downloadedBy: `Client (${bundle.maskedEmail})`,
  });
}

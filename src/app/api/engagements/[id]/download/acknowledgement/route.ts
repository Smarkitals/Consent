import { handleAdminPdfDownload } from "@/lib/pdf/handle-download";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return handleAdminPdfDownload(params.id, "acknowledgement");
}

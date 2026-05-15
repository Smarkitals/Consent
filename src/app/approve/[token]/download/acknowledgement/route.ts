import { handleClientPdfDownload } from "@/lib/pdf/handle-download";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { token: string } }) {
  return handleClientPdfDownload(params.token, "acknowledgement");
}

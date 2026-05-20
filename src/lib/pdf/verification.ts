import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { getSiteUrl } from "@/lib/site-url";

export function getPublicVerificationCode(bundle: PdfEngagementBundle): string {
  return (
    bundle.engagement.publicVerificationCode ??
    bundle.engagement.approvalCertificateData?.verificationCode ??
    "—"
  );
}

export function getVerificationPageUrl(verificationCode: string): string {
  const base = getSiteUrl();
  const code = verificationCode.trim();
  if (!code || code === "—") return `${base}/verify`;
  return `${base}/verify?code=${encodeURIComponent(code)}`;
}

export type PdfVerificationContext = {
  verificationCode: string;
  verificationUrl: string;
};

export function buildPdfVerificationContext(bundle: PdfEngagementBundle): PdfVerificationContext {
  const verificationCode = getPublicVerificationCode(bundle);
  return {
    verificationCode,
    verificationUrl: getVerificationPageUrl(verificationCode),
  };
}

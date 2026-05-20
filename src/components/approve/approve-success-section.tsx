"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";

const primaryLink = cn(
  "inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-[var(--accent-forest)] px-6 text-sm font-semibold text-[var(--surface-ivory)] shadow-sm transition hover:bg-[#234228] disabled:pointer-events-none disabled:opacity-60 sm:w-auto"
);

const secondaryLink = cn(
  "inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-6 text-sm font-medium text-[var(--text-charcoal)] transition hover:bg-[var(--surface-muted)] disabled:pointer-events-none disabled:opacity-60 sm:w-auto"
);

type DownloadKey = "agreement" | "acknowledgement";

function parseFilename(contentDisposition: string | null, fallback: string) {
  if (!contentDisposition) return fallback;
  const quoted = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (quoted?.[1]) return decodeURIComponent(quoted[1].trim());
  const plain = contentDisposition.match(/filename="([^"]+)"/i);
  if (plain?.[1]) return plain[1].trim();
  const loose = contentDisposition.match(/filename=([^;\s]+)/i);
  if (loose?.[1]) return loose[1].replace(/"/g, "").trim();
  return fallback;
}

async function downloadPdf(url: string, fallbackName: string) {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new Error("Download failed.");
  const blob = await res.blob();
  const filename = parseFilename(res.headers.get("Content-Disposition"), fallbackName);
  const objectUrl = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

type DownloadBusy = Record<DownloadKey, boolean>;

export function ApproveSuccessSection({
  rawToken,
  doc,
  verificationCode,
  approvedAt,
  approvedDocumentVersion,
}: {
  rawToken: string;
  doc: EngagementDocumentView;
  verificationCode: string | null;
  approvedAt: string;
  approvedDocumentVersion: number;
}) {
  const [busy, setBusy] = useState<DownloadBusy>({ agreement: false, acknowledgement: false });
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const base = `/approve/${rawToken}/download`;

  async function onDownload(key: DownloadKey) {
    if (busy[key]) return;
    setDownloadError(null);
    setBusy((b) => ({ ...b, [key]: true }));
    const path = key === "agreement" ? `${base}/agreement` : `${base}/acknowledgement`;
    const fallback = key === "agreement" ? "signed-agreement.pdf" : "acknowledgement.pdf";
    try {
      await downloadPdf(path, fallback);
    } catch {
      setDownloadError("Download could not be started. Please try again.");
    } finally {
      setBusy((b) => ({ ...b, [key]: false }));
    }
  }

  return (
    <section
      id="consent-success"
      tabIndex={-1}
      className="scroll-mt-20 bg-[var(--surface-ivory)] px-6 py-16 sm:px-8 sm:py-20"
      aria-labelledby="consent-success-heading"
    >
      <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-8 text-center shadow-sm sm:p-10">
        <h2 id="consent-success-heading" className="font-serif text-2xl font-medium text-[var(--accent-forest)]">
          Consent Successfully Recorded
        </h2>
        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-slate)]">
          Smarkitals Strategist LLP
        </p>
        <p className="mt-4 text-sm font-medium text-[var(--text-charcoal)]">{doc.serviceLabel}</p>
        <p className="mt-1 text-xs text-[var(--text-slate)]">{doc.periodLabel}</p>
        <dl className="mt-8 space-y-4 border-t border-[var(--border-soft)] pt-8 text-left text-sm">
          <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
            <dt className="text-[var(--text-slate)]">Timestamp</dt>
            <dd className="font-mono text-[var(--text-charcoal)]">{new Date(approvedAt).toLocaleString()}</dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
            <dt className="text-[var(--text-slate)]">Engagement ID</dt>
            <dd className="break-all font-mono text-xs text-[var(--text-charcoal)]">{doc.engagementId}</dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
            <dt className="text-[var(--text-slate)]">Document version</dt>
            <dd className="font-mono text-[var(--text-charcoal)]">{approvedDocumentVersion}</dd>
          </div>
          {verificationCode ? (
            <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
              <dt className="text-[var(--text-slate)]">Verification code</dt>
              <dd className="font-mono text-sm font-semibold text-[var(--text-charcoal)]">{verificationCode}</dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-8 text-sm leading-relaxed text-[var(--text-slate)]">
          Your acknowledgement is on file. You may use the verification code on the firm&apos;s public verification page
          where applicable. Please download and retain the documents below for your records.
        </p>

        {downloadError ? (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50/90 px-3 py-2 text-sm text-red-900" role="alert">
            {downloadError}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            className={primaryLink}
            disabled={busy.agreement}
            onClick={() => void onDownload("agreement")}
          >
            {busy.agreement ? (
              <>
                <LoadingSpinner size="sm" label="Preparing agreement" />
                Preparing...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download Signed Agreement
              </>
            )}
          </button>
          <button
            type="button"
            className={secondaryLink}
            disabled={busy.acknowledgement}
            onClick={() => void onDownload("acknowledgement")}
          >
            {busy.acknowledgement ? (
              <>
                <LoadingSpinner className="text-[var(--accent-forest)]" size="sm" label="Preparing certificate" />
                Preparing...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-[var(--accent-forest)]" />
                Download Acknowledgement Certificate
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

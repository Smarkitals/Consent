"use client";

import { Download } from "lucide-react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { cn } from "@/lib/utils";

const primaryLink = cn(
  "inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-forest)] px-6 text-sm font-semibold text-[var(--surface-ivory)] shadow-sm transition hover:bg-[#234228] sm:w-auto"
);

const secondaryLink = cn(
  "inline-flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-6 text-sm font-medium text-[var(--text-charcoal)] transition hover:bg-[var(--surface-muted)] sm:w-auto"
);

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

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href={`/approve/${rawToken}/download/agreement`} className={primaryLink} download>
            <Download className="h-4 w-4" />
            Download Signed Agreement
          </a>
          <a href={`/approve/${rawToken}/download/acknowledgement`} className={secondaryLink} download>
            <Download className="h-4 w-4 text-[var(--accent-forest)]" />
            Download Acknowledgement Certificate
          </a>
        </div>
      </div>
    </section>
  );
}

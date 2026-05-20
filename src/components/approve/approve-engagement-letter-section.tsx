"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { buildAgreementExecutionAppendixPlain } from "@/lib/agreement-execution-appendix";
import { cn } from "@/lib/utils";

export function ApproveEngagementLetterSection({
  doc,
  readOnly,
}: {
  doc: EngagementDocumentView;
  readOnly: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setInView(true);
        });
      },
      { root: null, rootMargin: "-8% 0px -12% 0px", threshold: 0.06 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const displayName = doc.businessName?.trim() || doc.clientName;
  const baseLetter =
    doc.renderedEngagementLetter?.trim() ||
    doc.engagementLetterText?.trim() ||
    "Engagement letter is not available for this record. Please contact your advisor.";

  const letter = useMemo(() => {
    const appendix = buildAgreementExecutionAppendixPlain({
      displayClientName: displayName,
      engagementCode: doc.engagementCode,
      electronicAcceptance: doc.electronicAcceptance
        ? {
            acceptedAt: doc.electronicAcceptance.atIso,
            ipAddress: doc.electronicAcceptance.ipAddress,
            clientEmail: doc.electronicAcceptance.email,
          }
        : null,
    });
    return `${baseLetter}\n${appendix}`;
  }, [baseLetter, displayName, doc.engagementCode, doc.electronicAcceptance]);

  return (
    <section
      ref={sectionRef}
      id="engagement-letter"
      tabIndex={-1}
      className={cn(
        "scroll-mt-[var(--approve-sticky-nav-height)] border-b border-[var(--border-soft)] bg-[var(--surface-ivory)] px-6 py-14 sm:px-8 sm:py-16",
        "motion-safe:transition-[box-shadow,ring-color] motion-safe:duration-700",
        inView ? "shadow-[0_12px_48px_rgba(31,77,63,0.08)] ring-1 ring-[var(--accent-forest)]/18" : ""
      )}
      aria-labelledby="engagement-letter-heading"
    >
      <div className="mx-auto max-w-3xl">
        {readOnly ? (
          <span className="mb-3 inline-block rounded-full border border-[var(--border-soft)] bg-[var(--surface-muted)]/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-slate)]">
            Recorded
          </span>
        ) : null}
        <h2
          id="engagement-letter-heading"
          className="font-serif text-2xl font-medium tracking-tight text-[var(--text-charcoal)] sm:text-3xl"
        >
          {doc.letterHeading}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-slate)]">{doc.letterSubheading}</p>
        <div className="mt-8 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] shadow-sm">
          <div className="border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/30 px-5 py-3.5 sm:px-6">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
              {doc.clientName} · {doc.serviceLabel} · Template v{doc.templateVersion}
            </p>
          </div>
          <div className="max-h-[min(70vh,42rem)] overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
            <pre className="whitespace-pre-wrap font-sans text-[0.875rem] leading-[1.8] text-[var(--text-charcoal)]">
              {letter}
            </pre>
          </div>
        </div>
        <p className="mt-4 text-center text-[11px] text-[var(--text-slate)]">
          Document version <span className="font-mono text-[var(--text-charcoal)]">{doc.documentVersion}</span>
        </p>
      </div>
    </section>
  );
}

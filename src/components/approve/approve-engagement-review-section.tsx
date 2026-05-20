import { useEffect, useMemo, useRef, useState } from "react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { buildAgreementExecutionAppendixPlain } from "@/lib/agreement-execution-appendix";
import { cn } from "@/lib/utils";

const DEFAULT_ENGAGEMENT_LETTER =
  "Your formal engagement letter and scope of services for this matter are maintained in our records. The materials below form part of your consent review. If you require a copy of the signed letter, please contact your advisor.";

const DEFAULT_IMPORTANT_DECLARATIONS =
  "Important declarations and representations may be set out in the dedicated section below, or within the risk disclosure and consent clauses. Please read each block carefully before authorising.";

function DocPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] shadow-sm">
      <div className="border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/30 px-5 py-3.5 sm:px-6">
        <h3 className="font-serif text-base font-medium tracking-tight text-[var(--text-charcoal)] sm:text-lg">{title}</h3>
      </div>
      <div className="px-5 py-5 text-[0.875rem] leading-[1.75] text-[var(--text-slate)] sm:px-6 sm:py-6">{children}</div>
    </div>
  );
}

export function ApproveEngagementReviewSection({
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
  const rows = useMemo(() => {
    const fs = doc.filingSummary;
    if (!fs) return [];
    return [
      ["Regime / return context", fs.regime],
      ["Gross total income", fs.grossTotalIncome],
      ["Total deductions", fs.totalDeductions],
      ["Taxable income", fs.taxableIncome],
      ["Tax payable", fs.taxPayable],
      ["Taxes paid", fs.taxesPaid],
      ["Refund due", fs.refundDue],
      ["Balance payable", fs.balancePayable],
    ].filter(([, v]) => v !== null && v !== undefined && String(v).length > 0) as [string, string][];
  }, [doc.filingSummary]);

  const displayName = doc.businessName?.trim() || doc.clientName;
  const baseEngagementLetter =
    doc.renderedEngagementLetter?.trim() ||
    doc.engagementLetterText?.trim() ||
    DEFAULT_ENGAGEMENT_LETTER;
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
    return `${baseEngagementLetter}\n${appendix}`;
  }, [baseEngagementLetter, displayName, doc.engagementCode, doc.electronicAcceptance]);
  const important = doc.importantDeclarationsText?.trim() || DEFAULT_IMPORTANT_DECLARATIONS;
  const risk = doc.riskDeclarationText?.trim() || "—";
  const clauses = doc.consentClausesText?.trim() || doc.clientAuthorizationText?.trim() || "—";

  return (
    <section
      ref={sectionRef}
      id="engagement-review"
      tabIndex={-1}
      className={cn(
        "border-b border-[var(--border-soft)] bg-[var(--surface-ivory)] px-6 py-14 sm:px-8 sm:py-16",
        "scroll-mt-[var(--approve-sticky-nav-height)] motion-safe:transition-[box-shadow,ring-color,transform] motion-safe:duration-700 motion-safe:ease-out",
        inView
          ? "shadow-[0_12px_48px_rgba(31,77,63,0.08)] ring-1 ring-[var(--accent-forest)]/18 motion-safe:translate-y-0"
          : "shadow-none ring-0 motion-safe:translate-y-0.5 motion-safe:opacity-[0.99]"
      )}
      aria-labelledby="engagement-review-heading"
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {readOnly ? (
            <span className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-muted)]/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-slate)]">
              Recorded
            </span>
          ) : null}
        </div>
        <h2
          id="engagement-review-heading"
          className="font-serif text-2xl font-medium tracking-tight text-[var(--text-charcoal)] sm:text-3xl"
        >
          Engagement review
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-slate)]">
          Please read each section carefully. This document-style layout reflects the information on which your consent
          is requested.
        </p>

        <div className="mt-10 space-y-6">
          <DocPanel title="1. Client">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">Name</dt>
                <dd className="mt-1 font-medium text-[var(--text-charcoal)]">{doc.clientName}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">PAN</dt>
                <dd className="mt-1 font-mono text-sm text-[var(--text-charcoal)]">{doc.clientPan ?? "—"}</dd>
              </div>
            </dl>
          </DocPanel>

          <DocPanel title="2. Assessment year & filing type">
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                  Assessment year
                </dt>
                <dd className="mt-1 font-medium text-[var(--text-charcoal)]">{doc.assessmentYear}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                  Filing type
                </dt>
                <dd className="mt-1 text-[var(--text-charcoal)]">{doc.filingType ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                  Tax regime
                </dt>
                <dd className="mt-1 text-[var(--text-charcoal)]">{doc.taxRegime ?? "—"}</dd>
              </div>
            </dl>
          </DocPanel>

          <DocPanel title="3. Engagement letter">
            <p className="whitespace-pre-wrap text-[0.9375rem] leading-[1.8]">{letter}</p>
          </DocPanel>

          <DocPanel title="4. Filing summary">
            {!doc.filingSummary ? (
              <p className="text-[var(--text-slate)]">No filing summary is attached to this engagement.</p>
            ) : rows.length === 0 && !doc.filingSummary.notes ? (
              <p className="text-[var(--text-slate)]">Figures will appear here when provided by your advisor.</p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[var(--border-soft)]">
                <table className="w-full text-left text-sm">
                  <tbody>
                    {rows.map(([k, v]) => (
                      <tr key={k} className="border-b border-[var(--border-soft)] last:border-0">
                        <th className="w-[38%] bg-[var(--surface-muted)]/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                          {k}
                        </th>
                        <td className="px-4 py-2.5 font-mono text-[var(--text-charcoal)]">{v}</td>
                      </tr>
                    ))}
                    {doc.filingSummary.notes ? (
                      <tr>
                        <th className="align-top bg-[var(--surface-muted)]/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                          Notes
                        </th>
                        <td className="whitespace-pre-wrap px-4 py-2.5 text-[var(--text-charcoal)]">{doc.filingSummary.notes}</td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </DocPanel>

          <DocPanel title="5. Important declarations">
            <p className="whitespace-pre-wrap text-[0.9375rem] leading-[1.8]">{important}</p>
          </DocPanel>

          <DocPanel title="6. Risk disclosure">
            <p className="whitespace-pre-wrap text-[0.9375rem] leading-[1.8]">{risk}</p>
          </DocPanel>

          <DocPanel title="7. Consent clauses">
            <p className="whitespace-pre-wrap text-[0.9375rem] leading-[1.8]">{clauses}</p>
          </DocPanel>

          <p className="text-center text-[11px] text-[var(--text-slate)]">
            Document version <span className="font-mono text-[var(--text-charcoal)]">{doc.documentVersion}</span>
            {readOnly ? " — locked after consent." : null}
          </p>
        </div>
      </div>
    </section>
  );
}

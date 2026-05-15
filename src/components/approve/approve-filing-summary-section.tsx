"use client";

import { useMemo } from "react";
import type { EngagementDocumentView } from "@/lib/approve-portal";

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

export function ApproveFilingSummarySection({ doc }: { doc: EngagementDocumentView }) {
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

  return (
    <section
      id="filing-summary"
      className="scroll-mt-[var(--approve-sticky-nav-height)] border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/15 px-6 py-14 sm:px-8 sm:py-16"
      aria-labelledby="filing-summary-heading"
    >
      <div className="mx-auto max-w-3xl">
        <h2
          id="filing-summary-heading"
          className="font-serif text-2xl font-medium tracking-tight text-[var(--text-charcoal)] sm:text-3xl"
        >
          Filing summary
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-slate)]">
          Figures presented for your review before mandatory declarations and OTP consent.
        </p>
        <div className="mt-8">
          <DocPanel title="Tax computation summary">
            {!doc.filingSummary ? (
              <p>No filing summary is attached to this engagement.</p>
            ) : rows.length === 0 && !doc.filingSummary.notes ? (
              <p>Figures will appear here when provided by your advisor.</p>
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
                        <td className="whitespace-pre-wrap px-4 py-2.5 text-[var(--text-charcoal)]">
                          {doc.filingSummary.notes}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </DocPanel>
        </div>
      </div>
    </section>
  );
}

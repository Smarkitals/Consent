"use client";

import { useCallback, useState } from "react";
import type { ApprovePortalState, EngagementDocumentView } from "@/lib/approve-portal";
import { ApproveNavbar } from "./approve-navbar";
import { ApproveHeroSection } from "./approve-hero-section";
import { ApproveServicesSection } from "./approve-services-section";
import { ApproveConsentIntroSection } from "./approve-consent-intro-section";
import { ApproveEngagementLetterSection } from "./approve-engagement-letter-section";
import { ApproveFilingSummarySection } from "./approve-filing-summary-section";
import { ApproveMandatoryDeclarationsSection } from "./approve-mandatory-declarations-section";
import { ApproveOtpConsentSection } from "./approve-otp-consent-section";
import { ApproveSuccessSection } from "./approve-success-section";

type FlowApproved = {
  kind: "approved";
  doc: EngagementDocumentView;
  verificationCode: string | null;
  approvedAt: string;
  approvedDocumentVersion: number;
};

type FlowPending = { kind: "pending"; doc: EngagementDocumentView };

type FlowState = FlowPending | FlowApproved;

type ClientPortalReadyState = Exclude<
  ApprovePortalState,
  { kind: "invalid" } | { kind: "revoked" } | { kind: "superseded" }
>;

function initialFlow(initial: ClientPortalReadyState): FlowState {
  if (initial.kind === "pending") return { kind: "pending", doc: initial.doc };
  return {
    kind: "approved",
    doc: initial.doc,
    verificationCode: initial.verificationCode,
    approvedAt: initial.approvedAt ?? new Date().toISOString(),
    approvedDocumentVersion: initial.approvedDocumentVersion,
  };
}

function SectionRule() {
  return (
    <div className="mx-auto max-w-5xl px-6 sm:px-8" aria-hidden="true">
      <div className="h-px w-full bg-[var(--border-soft)]" />
    </div>
  );
}

export function ApproveFlowPage({
  rawToken,
  initial,
}: {
  rawToken: string;
  initial: ClientPortalReadyState;
}) {
  const [flow, setFlow] = useState<FlowState>(() => initialFlow(initial));
  const [allDeclarationsAccepted, setAllDeclarationsAccepted] = useState(
    () => initial.kind === "pending" && initial.doc.allDeclarationsAccepted
  );

  const onOtpSuccess = useCallback(
    (payload: {
      verificationCode: string | null;
      approvedAt: string;
      approvedDocumentVersion: number;
    }) => {
      setFlow((prev) => {
        if (prev.kind !== "pending") return prev;
        return {
          kind: "approved",
          doc: prev.doc,
          verificationCode: payload.verificationCode,
          approvedAt: payload.approvedAt,
          approvedDocumentVersion: payload.approvedDocumentVersion,
        };
      });
    },
    []
  );

  const readOnly = flow.kind === "approved";

  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] text-[var(--text-charcoal)]">
      <ApproveNavbar />
      <main>
        <ApproveHeroSection />
        <ApproveServicesSection />
        <ApproveConsentIntroSection />
        <SectionRule />
        <ApproveEngagementLetterSection doc={flow.doc} readOnly={readOnly} />
        {flow.doc.declarationKind === "ITR" ? <ApproveFilingSummarySection doc={flow.doc} /> : null}
        {flow.kind === "pending" ? (
          <>
            <ApproveMandatoryDeclarationsSection
              doc={flow.doc}
              readOnly={false}
              onAllAcceptedChange={setAllDeclarationsAccepted}
            />
            <ApproveOtpConsentSection
              rawToken={rawToken}
              doc={flow.doc}
              allDeclarationsAccepted={allDeclarationsAccepted}
              onSuccess={onOtpSuccess}
            />
          </>
        ) : (
          <>
            <ApproveMandatoryDeclarationsSection
              doc={flow.doc}
              readOnly
              onAllAcceptedChange={() => {}}
            />
            <section className="border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/20 px-6 py-10 sm:px-8">
              <div className="mx-auto max-w-xl rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] px-5 py-4 text-center text-sm text-[var(--text-slate)]">
                Consent is on file for this engagement. OTP authorisation was completed successfully.
              </div>
            </section>
          </>
        )}
        {flow.kind === "approved" ? (
          <ApproveSuccessSection
            rawToken={rawToken}
            doc={flow.doc}
            verificationCode={flow.verificationCode}
            approvedAt={flow.approvedAt}
            approvedDocumentVersion={flow.approvedDocumentVersion}
          />
        ) : null}
      </main>
    </div>
  );
}

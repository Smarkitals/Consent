"use client";

import { useCallback, useEffect, useState } from "react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { getDeclarationsForKind } from "@/lib/mandatory-declarations";
import { cn } from "@/lib/utils";

const MASTER_LABEL =
  "I have read, understood, and accept all mandatory declarations.";

const MASTER_NOTE =
  "By selecting this checkbox, each declaration below is deemed individually accepted and will be recorded upon OTP verification.";

type DeclState = {
  key: string;
  text: string;
  accepted: boolean;
};

function initialDeclarations(doc: EngagementDocumentView): DeclState[] {
  if (doc.mandatoryDeclarations.length > 0) {
    return doc.mandatoryDeclarations.map((d) => ({
      key: d.key,
      text: d.text,
      accepted: d.accepted,
    }));
  }
  return getDeclarationsForKind(doc.declarationKind).map((d) => ({
    key: d.key,
    text: d.text,
    accepted: false,
  }));
}

export function ApproveMandatoryDeclarationsSection({
  doc,
  readOnly,
  onAllAcceptedChange,
}: {
  doc: EngagementDocumentView;
  readOnly: boolean;
  onAllAcceptedChange: (all: boolean) => void;
}) {
  const [declarations, setDeclarations] = useState<DeclState[]>(() => initialDeclarations(doc));

  const syncAll = useCallback(
    (items: DeclState[]) => {
      onAllAcceptedChange(items.every((d) => d.accepted));
    },
    [onAllAcceptedChange]
  );

  useEffect(() => {
    syncAll(declarations);
  }, [declarations, syncAll]);

  useEffect(() => {
    if (readOnly) {
      setDeclarations(initialDeclarations(doc));
    }
  }, [readOnly, doc]);

  const allAccepted = declarations.every((d) => d.accepted);

  const onMasterChange = (checked: boolean) => {
    if (readOnly) return;
    setDeclarations((prev) => prev.map((d) => ({ ...d, accepted: checked })));
  };

  return (
    <section
      id="mandatory-declarations"
      className="scroll-mt-[var(--approve-sticky-nav-height)] border-b border-[var(--border-soft)] bg-[var(--surface-ivory)] px-6 py-14 sm:px-8 sm:py-16"
      aria-labelledby="mandatory-declarations-heading"
    >
      <div className="mx-auto max-w-xl">
        <h2
          id="mandatory-declarations-heading"
          className="font-serif text-2xl font-medium tracking-tight text-[var(--text-charcoal)] sm:text-3xl"
        >
          Mandatory declarations
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-slate)]">
          Please read each declaration in full. Individual items are shown for clarity; acceptance is confirmed via the
          checkbox below and is recorded in our systems only after you complete OTP verification.
        </p>

        <div
          className={cn(
            "mt-8 rounded-xl border px-5 py-5 transition-colors",
            allAccepted
              ? "border-[var(--accent-forest)]/35 bg-[var(--accent-forest)]/5"
              : "border-[var(--border-soft)] bg-[var(--surface-card)] shadow-sm"
          )}
        >
          <label
            className={cn("flex gap-3", readOnly ? "cursor-default" : "cursor-pointer")}
          >
            <input
              type="checkbox"
              checked={allAccepted}
              disabled={readOnly}
              onChange={(e) => onMasterChange(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-[var(--border-soft)] text-[var(--accent-forest)] focus:ring-[var(--accent-forest)]"
              aria-describedby="master-declaration-note"
            />
            <span className="text-sm font-medium leading-relaxed text-[var(--text-charcoal)]">{MASTER_LABEL}</span>
          </label>
          <p id="master-declaration-note" className="mt-3 pl-8 text-xs leading-relaxed text-[var(--text-slate)]">
            {MASTER_NOTE}
          </p>
        </div>

        <ul className="mt-6 space-y-3" aria-label="Individual mandatory declarations">
          {declarations.map((d, i) => (
            <li
              key={d.key}
              className={cn(
                "rounded-xl border px-4 py-4 transition-colors",
                d.accepted
                  ? "border-[var(--accent-forest)]/25 bg-[var(--accent-forest)]/[0.03]"
                  : "border-[var(--border-soft)] bg-[var(--surface-card)]/80"
              )}
            >
              <div className="flex gap-3">
                <input
                  type="checkbox"
                  checked={d.accepted}
                  disabled
                  readOnly
                  tabIndex={-1}
                  aria-hidden
                  className="mt-1 h-4 w-4 shrink-0 rounded border-[var(--border-soft)] text-[var(--accent-forest)] opacity-90"
                />
                <span className="text-sm leading-relaxed text-[var(--text-charcoal)]">
                  <span className="mr-2 font-mono text-[10px] text-[var(--text-slate)]">{i + 1}.</span>
                  {d.text}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <p
          className={cn(
            "mt-6 text-center text-sm",
            allAccepted ? "font-medium text-[var(--accent-forest)]" : "text-[var(--text-slate)]"
          )}
        >
          {allAccepted
            ? "All declarations accepted — you may proceed to OTP."
            : "Select the checkbox above to accept all declarations and continue."}
        </p>
      </div>
    </section>
  );
}

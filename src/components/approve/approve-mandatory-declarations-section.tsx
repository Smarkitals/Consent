"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import {
  acceptAllMandatoryDeclarationsAction,
  getMandatoryDeclarationStatusAction,
} from "@/lib/actions/mandatory-declarations";
import { getDeclarationsForKind } from "@/lib/mandatory-declarations";
import { cn } from "@/lib/utils";

const MASTER_LABEL =
  "I have read, understood, and accept all mandatory declarations.";

const MASTER_NOTE =
  "By selecting this checkbox, each declaration below is deemed individually accepted and recorded.";

type DeclState = {
  key: string;
  text: string;
  accepted: boolean;
};

export function ApproveMandatoryDeclarationsSection({
  rawToken,
  doc,
  readOnly,
  onAllAcceptedChange,
}: {
  rawToken: string;
  doc: EngagementDocumentView;
  readOnly: boolean;
  onAllAcceptedChange: (all: boolean) => void;
}) {
  const [declarations, setDeclarations] = useState<DeclState[]>(
    doc.mandatoryDeclarations.length > 0
      ? doc.mandatoryDeclarations
      : getDeclarationsForKind(doc.declarationKind).map((d) => ({
          key: d.key,
          text: d.text,
          accepted: false,
        }))
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
    if (readOnly) return;
    startTransition(async () => {
      const res = await getMandatoryDeclarationStatusAction(rawToken);
      if (res.ok) {
        setDeclarations(res.declarations);
        syncAll(res.declarations);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawToken, readOnly]);

  const allAccepted = declarations.every((d) => d.accepted);

  const acceptAll = () => {
    if (readOnly || pending || allAccepted) return;
    setError(null);
    startTransition(async () => {
      const res = await acceptAllMandatoryDeclarationsAction(rawToken);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDeclarations(res.declarations);
      syncAll(res.declarations);
    });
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
          Confirm your acceptance once below. Each declaration is recorded individually with timestamp and audit
          metadata.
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
            className={cn(
              "flex gap-3",
              readOnly || allAccepted ? "cursor-default" : "cursor-pointer"
            )}
          >
            <input
              type="checkbox"
              checked={allAccepted}
              disabled={readOnly || pending || allAccepted}
              onChange={(e) => {
                if (e.target.checked) acceptAll();
              }}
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

        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}

        <p
          className={cn(
            "mt-6 text-center text-sm",
            allAccepted ? "font-medium text-[var(--accent-forest)]" : "text-[var(--text-slate)]"
          )}
        >
          {pending
            ? "Recording your acceptance…"
            : allAccepted
              ? "All declarations accepted — you may proceed to OTP."
              : "Select the checkbox above to accept all declarations and continue."}
        </p>
      </div>
    </section>
  );
}

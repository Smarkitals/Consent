"use client";

import { useCallback, useRef, useState } from "react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";

const SECTION_ID = "engagement-letter";

const buttonClassName =
  "inline-flex min-h-[3rem] min-w-[12.5rem] items-center justify-center gap-2 rounded-lg bg-[var(--accent-forest)] px-8 text-sm font-semibold tracking-[0.02em] text-[var(--surface-ivory)] shadow-[0_1px_2px_rgba(30,30,30,0.06)] transition-colors duration-200 hover:bg-[var(--accent-forest-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-ivory)] active:scale-[0.99] motion-safe:active:transition-transform disabled:pointer-events-none disabled:opacity-70";

export function ContinueToConsentButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const lockRef = useRef(false);

  const scrollToEngagement = useCallback(() => {
    if (lockRef.current) return;
    lockRef.current = true;
    setBusy(true);
    const run = () => {
      const el = document.getElementById(SECTION_ID);
      if (!el) {
        console.error("Engagement letter section not found");
        lockRef.current = false;
        setBusy(false);
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.requestAnimationFrame(() => {
        try {
          el.focus({ preventScroll: true });
        } catch {
          /* ignore focus errors in older browsers */
        }
      });
    };

    window.requestAnimationFrame(run);
    window.setTimeout(() => {
      lockRef.current = false;
      setBusy(false);
    }, 450);
  }, []);

  return (
    <button
      type="button"
      className={cn(className ?? buttonClassName)}
      onClick={scrollToEngagement}
      disabled={busy}
      aria-busy={busy}
    >
      {busy ? (
        <>
          <LoadingSpinner size="sm" label="Scrolling to consent" />
          Continue...
        </>
      ) : (
        "Continue to Consent"
      )}
    </button>
  );
}

export { buttonClassName as continueToConsentButtonClassName };

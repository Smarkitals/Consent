"use client";

import { useCallback } from "react";

const SECTION_ID = "engagement-letter";

const buttonClassName =
  "inline-flex min-h-[3rem] min-w-[12.5rem] items-center justify-center rounded-lg bg-[var(--accent-forest)] px-8 text-sm font-semibold tracking-[0.02em] text-[var(--surface-ivory)] shadow-[0_1px_2px_rgba(30,30,30,0.06)] transition-colors duration-200 hover:bg-[var(--accent-forest-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-ivory)] active:scale-[0.99] motion-safe:active:transition-transform";

export function ContinueToConsentButton({ className }: { className?: string }) {
  const scrollToEngagement = useCallback(() => {
    const run = () => {
      const el = document.getElementById(SECTION_ID);
      if (!el) {
        console.error("Engagement letter section not found");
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

    // Ensures DOM is ready after hydration / refresh
    window.requestAnimationFrame(run);
  }, []);

  return (
    <button type="button" className={className ?? buttonClassName} onClick={scrollToEngagement}>
      Continue to Consent
    </button>
  );
}

export { buttonClassName as continueToConsentButtonClassName };

const className =
  "inline-flex min-h-[3rem] min-w-[12.5rem] items-center justify-center rounded-lg bg-[var(--accent-forest)] px-8 text-sm font-semibold tracking-[0.02em] text-[var(--surface-ivory)] shadow-[0_1px_2px_rgba(30,30,30,0.06)] transition-colors duration-200 hover:bg-[var(--accent-forest-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2";

/** Primary CTA: native anchor for reliable smooth scroll to the consent section. */
export function ContinueToConsentLink({ ringOffsetClass }: { ringOffsetClass: string }) {
  return (
    <a href="#consent" className={`${className} ${ringOffsetClass}`}>
      Continue to Consent
    </a>
  );
}

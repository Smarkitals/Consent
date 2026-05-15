import { ContinueToConsentButton, continueToConsentButtonClassName } from "./continue-to-consent-button";

export function ApproveHeroSection() {
  return (
    <section className="border-b border-[var(--border-soft)] px-6 py-14 sm:px-8 sm:py-16 md:py-20" aria-labelledby="approve-hero-heading">
      <div className="mx-auto max-w-3xl text-center">
        <h1
          id="approve-hero-heading"
          className="font-serif text-[1.65rem] font-medium leading-[1.2] tracking-tight text-balance text-[var(--text-charcoal)] sm:text-4xl md:text-[2.35rem] md:leading-[1.18]"
        >
          Planning Your Future Financially, But Not Sure Where to Start?
        </h1>
        <p className="mx-auto mt-8 max-w-2xl text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base sm:leading-[1.72]">
          Whether you are earning a salary, freelancing, building a side hustle, planning investments, managing taxes,
          or preparing for long-term financial goals — we help individuals make smarter financial and business decisions
          with clarity and confidence.
        </p>
        <div className="mt-10 flex justify-center">
          <ContinueToConsentButton className={continueToConsentButtonClassName} />
        </div>
        <p className="mx-auto mt-5 max-w-md text-xs leading-relaxed text-[var(--text-slate)]">
          Scroll to review your engagement on this secure page. Your link is personal—do not share it.
        </p>
      </div>
    </section>
  );
}

export function ApproveConsentIntroSection() {
  return (
    <section className="border-b border-[var(--border-soft)] px-6 py-14 sm:px-8 sm:py-16" aria-labelledby="approve-consent-intro-heading">
      <div className="mx-auto max-w-2xl text-center">
        <h2
          id="approve-consent-intro-heading"
          className="font-serif text-xl font-medium leading-snug text-[var(--text-charcoal)] sm:text-2xl"
        >
          Your Financial Journey Deserves Better Clarity
        </h2>
        <p className="mt-5 text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base">
          At Smarkitals Strategist LLP, we aim to simplify financial, taxation, and business-related decisions for
          individuals through practical guidance and structured support.
        </p>
        <p className="mt-5 text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base">
          Your secure consent link is shared by Smarkitals Strategist LLP over email or WhatsApp. Below, you can review
          your engagement materials in one place before digitally acknowledging them.
        </p>
      </div>
    </section>
  );
}

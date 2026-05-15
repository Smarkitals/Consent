import Link from "next/link";
import { cn } from "@/lib/utils";
import { FIRM_SERVICES } from "@/data/firm-services";
import { ConsentLinkHelper } from "@/components/landing/consent-link-helper";
import { ContinueToConsentLink } from "@/components/landing/continue-to-consent-link";

function SectionDivider() {
  return <div className="mx-auto max-w-5xl px-6 sm:px-8" aria-hidden="true">
    <div className="h-px w-full bg-[var(--border-soft)]" />
  </div>;
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] text-[var(--text-charcoal)]">
      {/* Slim top bar — not a marketing header */}
      <header className="border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5 sm:px-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-forest)]">
            Smarkitals Strategist LLP
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl">
        {/* 1. Hero */}
        <section className="px-6 py-16 sm:px-8 sm:py-20 md:py-24" aria-labelledby="hero-heading">
          <div className="mx-auto max-w-3xl text-center">
            <h1
              id="hero-heading"
              className="font-serif text-[1.65rem] font-medium leading-[1.2] tracking-tight text-balance text-[var(--text-charcoal)] sm:text-4xl md:text-[2.35rem] md:leading-[1.18]"
            >
              Planning Your Future Financially, But Not Sure Where to Start?
            </h1>
            <p className="mx-auto mt-8 max-w-2xl text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base sm:leading-[1.72]">
              Whether you are earning a salary, freelancing, building a side hustle, planning investments, managing
              taxes, or preparing for long-term financial goals — we help individuals make smarter financial and
              business decisions with clarity and confidence.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5">
              <ContinueToConsentLink ringOffsetClass="focus-visible:ring-offset-[var(--surface-ivory)]" />
              <Link
                href="#services"
                className="inline-flex min-h-[3rem] items-center justify-center px-5 text-sm font-medium text-[var(--text-slate)] underline decoration-[var(--border-soft)] decoration-1 underline-offset-[0.35em] transition-colors hover:text-[var(--text-charcoal)] hover:decoration-[var(--text-slate)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2"
              >
                Review Services
              </Link>
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* 2. Services */}
        <section id="services" className="scroll-mt-20 px-6 py-16 sm:px-8 sm:py-20 md:py-20" aria-labelledby="services-heading">
          <div className="mx-auto max-w-5xl">
            <h2
              id="services-heading"
              className="mx-auto max-w-2xl text-center font-serif text-2xl font-medium leading-snug tracking-tight text-[var(--text-charcoal)] sm:text-[1.75rem] md:text-3xl"
            >
              Want Better Control Over Your Money?
            </h2>
            <ul className="mt-12 grid list-none gap-5 sm:grid-cols-2 lg:grid-cols-2 lg:gap-6">
              {FIRM_SERVICES.map(({ Icon, title, description }) => (
                <li key={title}>
                  <article
                    className={cn(
                      "group flex h-full flex-col rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-7 shadow-[0_1px_3px_rgba(30,30,30,0.04)] transition-[box-shadow,transform,border-color] duration-200",
                      "hover:border-[#dcd8cf] hover:shadow-[0_4px_20px_rgba(30,30,30,0.06)] motion-safe:hover:-translate-y-px"
                    )}
                  >
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--surface-ivory)] text-[var(--accent-forest)] transition-colors group-hover:border-[#dcd8cf]">
                      <Icon className="h-5 w-5 stroke-[1.5]" aria-hidden />
                    </div>
                    <h3 className="font-serif text-lg font-medium leading-snug text-[var(--text-charcoal)]">{title}</h3>
                    <p className="mt-3 flex-1 text-[0.875rem] leading-[1.7] text-[var(--text-slate)]">{description}</p>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <SectionDivider />

        {/* 3. Closing */}
        <section className="px-6 py-16 sm:px-8 sm:py-20 md:py-20" aria-labelledby="closing-heading">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="closing-heading"
              className="font-serif text-2xl font-medium leading-snug tracking-tight text-[var(--text-charcoal)] sm:text-[1.75rem] md:text-3xl"
            >
              Your Financial Journey Deserves Better Clarity
            </h2>
            <p className="mt-6 text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base sm:leading-[1.72]">
              At Smarkitals Strategist LLP, we aim to simplify financial, taxation, and business-related decisions for
              individuals through practical guidance and structured support.
            </p>
          </div>
        </section>

        <SectionDivider />

        {/* 4. Consent */}
        <section
          id="consent"
          className="scroll-mt-[5.5rem] px-6 py-16 sm:scroll-mt-24 sm:px-8 sm:pb-20 sm:pt-16 md:py-20"
          aria-labelledby="consent-heading"
        >
          <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-8 shadow-[0_2px_12px_rgba(30,30,30,0.04)] sm:p-10 md:p-11">
            <h2
              id="consent-heading"
              className="text-center font-serif text-xl font-medium leading-snug tracking-tight text-[var(--text-charcoal)] sm:text-2xl"
            >
              Proceed With Digital Consent
            </h2>
            <p className="mt-5 text-center text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base">
              Securely review and digitally acknowledge the engagement terms shared by Smarkitals Strategist LLP.
            </p>
            <p className="mt-5 text-center text-[0.9375rem] leading-[1.75] text-[var(--text-slate)] sm:text-base">
              Your secure consent link is shared by Smarkitals Strategist LLP over email or WhatsApp. Please open that
              link to review and digitally acknowledge your engagement.
            </p>
            <p className="mt-4 text-center text-[0.8125rem] leading-[1.7] text-[var(--text-slate)]">
              Consent links are issued individually for each engagement. This page does not start a consent session by
              itself—you need the link or token your advisor sent you.
            </p>
            <div className="mt-9 flex justify-center">
              <ContinueToConsentLink ringOffsetClass="focus-visible:ring-offset-[var(--surface-card)]" />
            </div>
            <ConsentLinkHelper />
          </div>
        </section>
      </main>

      {/* 5. Footer */}
      <footer className="border-t border-[var(--border-soft)] bg-[var(--surface-ivory)] px-6 py-8 sm:px-8">
        <nav
          className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-[0.8125rem] text-[var(--text-slate)] sm:flex-row"
          aria-label="Footer"
        >
          <span className="font-medium text-[var(--text-charcoal)]">Smarkitals Strategist LLP</span>
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
            <li>
              <Link href="/privacy" className="transition-colors hover:text-[var(--text-charcoal)]">
                Privacy
              </Link>
            </li>
            <li>
              <a href="mailto:contact@smarkitals.in" className="transition-colors hover:text-[var(--text-charcoal)]">
                Contact
              </a>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-[var(--text-charcoal)]">
                Terms
              </Link>
            </li>
          </ul>
        </nav>
      </footer>
    </div>
  );
}

import Link from "next/link";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] px-6 py-16 text-[var(--text-charcoal)] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-[var(--text-slate)] underline-offset-4 hover:underline">
          ← Back
        </Link>
        <h1 className="mt-8 font-serif text-3xl font-medium">Terms</h1>
        <p className="mt-6 text-sm leading-relaxed text-[var(--text-slate)]">
          This page will set out the terms governing use of firm communications, consent tools, and related services.
          Content to be finalized by the firm.
        </p>
      </div>
    </div>
  );
}

import Link from "next/link";

export function InvalidApproveLink({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] text-[var(--text-charcoal)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-8">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-forest)]">
            Smarkitals Strategist LLP
          </span>
          <span className="text-xs text-[var(--text-slate)]">Secure Digital Consent</span>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-6 py-20 sm:px-8">
        <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-10 text-center shadow-sm">
          <h1 className="font-serif text-2xl font-medium text-[var(--text-charcoal)]">Link unavailable</h1>
          <p className="mt-5 text-sm leading-relaxed text-[var(--text-slate)]">{message}</p>
          <p className="mt-6 text-xs leading-relaxed text-[var(--text-slate)]">
            If you believe this is an error, please contact your Smarkitals advisor. Consent can only be completed
            through a valid link issued to you.
          </p>
          <Link
            href="/"
            className="mt-10 inline-block text-sm font-medium text-[var(--accent-forest)] underline-offset-4 hover:underline"
          >
            Return to home
          </Link>
        </div>
      </main>
    </div>
  );
}

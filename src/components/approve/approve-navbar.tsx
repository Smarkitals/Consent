export function ApproveNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-0.5 px-6 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:px-8">
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent-forest)]">
          Smarkitals Strategist LLP
        </span>
        <span className="text-xs font-medium tracking-wide text-[var(--text-slate)]">Secure Digital Consent</span>
      </div>
    </header>
  );
}

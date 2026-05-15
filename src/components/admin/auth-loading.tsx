export function AuthLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-muted)] px-4">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--border-soft)] border-t-[var(--accent-forest)]" />
      <p className="mt-4 text-sm text-[var(--text-muted)]">Checking your session…</p>
    </div>
  );
}

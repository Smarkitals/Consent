type ArchivedBannerProps = {
  archivedAt: Date;
  archiveReason?: string | null;
  entityLabel: string;
};

export function ArchivedBanner({ archivedAt, archiveReason, entityLabel }: ArchivedBannerProps) {
  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-muted)]/40 px-5 py-4 text-sm text-[var(--text-charcoal)]">
      <p className="font-medium">Archived {entityLabel}</p>
      <p className="mt-1 text-xs text-[var(--text-muted)]">
        Archived {archivedAt.toLocaleString()}
        {archiveReason ? ` · ${archiveReason}` : null}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
        Read-only. Audit history, OTP logs, and signed agreements are preserved. This record appears only in the
        Archived view.
      </p>
    </div>
  );
}

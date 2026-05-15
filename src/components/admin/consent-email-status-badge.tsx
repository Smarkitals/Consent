import type { ConsentEmailStatus } from "@prisma/client";

const LABELS: Record<ConsentEmailStatus, string> = {
  NOT_SENT: "Not sent",
  SENT: "Sent",
  FAILED: "Failed",
  TEST_MODE: "Test mode",
};

const STYLES: Record<ConsentEmailStatus, string> = {
  NOT_SENT: "border-[var(--border-soft)] bg-white/80 text-[var(--text-muted)]",
  SENT: "border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 text-[var(--accent-forest)]",
  FAILED: "border-red-200 bg-red-50/90 text-red-800",
  TEST_MODE: "border-amber-200 bg-amber-50/90 text-amber-900",
};

export function ConsentEmailStatusBadge({ status }: { status: ConsentEmailStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}

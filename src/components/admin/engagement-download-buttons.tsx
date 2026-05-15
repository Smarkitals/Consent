import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

const DOWNLOADS = [
  { label: "Signed Engagement Agreement", path: "agreement" },
  { label: "Consent Acknowledgement Certificate", path: "acknowledgement" },
  { label: "Declaration Acceptance", path: "declarations" },
  { label: "Audit Trail", path: "audit-trail" },
] as const;

const linkClass = cn(
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[var(--border-soft)] bg-transparent px-3 text-sm font-medium text-[var(--text-charcoal)] transition hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2"
);

export function EngagementDownloadButtons({
  engagementId,
  approved,
}: {
  engagementId: string;
  approved: boolean;
}) {
  if (!approved) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        PDF downloads are available after the client completes OTP verification.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {DOWNLOADS.map((item) => (
        <a
          key={item.path}
          href={`/api/engagements/${engagementId}/download/${item.path}`}
          className={linkClass}
          download
        >
          <Download className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
          {item.label}
        </a>
      ))}
    </div>
  );
}

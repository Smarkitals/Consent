import { FIRM_IDENTITY_PARAGRAPH, FIRM_NAME } from "@/lib/firm-profile";
import { Lock } from "lucide-react";

/** Fixed firm block — shown in forms and preview; not editable. */
export function FirmIdentityLocked({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--accent-forest)]/20 bg-[var(--accent-forest)]/5">
      <div className="flex items-start gap-2 border-b border-[var(--accent-forest)]/15 px-4 py-3">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-forest)]" aria-hidden />
        <p className="text-xs font-medium text-[var(--accent-forest)]">
          Firm details are fixed and cannot be edited.
        </p>
      </div>
      <div className={compact ? "px-4 py-3" : "px-4 py-4 sm:px-5 sm:py-5"}>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">{FIRM_NAME}</p>
        <p className="mt-2 text-[0.8125rem] leading-[1.75] text-[var(--text-charcoal)]">{FIRM_IDENTITY_PARAGRAPH}</p>
      </div>
    </div>
  );
}

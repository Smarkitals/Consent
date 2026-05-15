import { isDev } from "@/lib/dev-log";
import { cn } from "@/lib/utils";

type NoticeKind = "stats" | "profile";

const PRODUCTION_COPY: Record<NoticeKind, string> = {
  stats:
    "Some dashboard figures are temporarily unavailable. You can continue using the rest of the console.",
  profile:
    "Your session is active. A few account details may be limited until the connection is restored.",
};

/** User-facing fallback — production only; development relies on console logs. */
export function AdminNotice({
  kind,
  visible,
  className,
}: {
  kind: NoticeKind;
  visible: boolean;
  detail?: string;
  className?: string;
}) {
  if (!visible || isDev) return null;

  return (
    <p
      role="status"
      className={cn(
        "mt-3 rounded-lg border border-[var(--border-soft)] bg-white/80 px-4 py-3 text-sm leading-relaxed text-[var(--text-muted)]",
        className
      )}
    >
      {PRODUCTION_COPY[kind]}
    </p>
  );
}

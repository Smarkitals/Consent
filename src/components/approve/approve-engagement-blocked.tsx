import Link from "next/link";
import { FirmLogoNav } from "@/components/branding/firm-logo";

export function RevokedEngagementNotice({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] text-[var(--text-charcoal)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center px-6 py-3.5 sm:px-8">
          <FirmLogoNav />
        </div>
      </header>
      <main className="mx-auto max-w-lg px-6 py-20 sm:px-8">
        <div className="rounded-2xl border border-red-200/80 bg-red-50/50 p-10 text-center shadow-sm">
          <h1 className="font-serif text-2xl font-medium text-red-950">Engagement revoked</h1>
          <p className="mt-5 text-sm leading-relaxed text-red-900/90">{message}</p>
          <p className="mt-6 text-xs leading-relaxed text-red-900/75">
            If you believe this is an error, please contact your Smarkitals advisor. This record is preserved for audit
            purposes only.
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

export function SupersededEngagementNotice({
  message,
  replacementEngagementCode,
}: {
  message: string;
  replacementEngagementCode: string;
}) {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] text-[var(--text-charcoal)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center px-6 py-3.5 sm:px-8">
          <FirmLogoNav />
        </div>
      </header>
      <main className="mx-auto max-w-lg px-6 py-20 sm:px-8">
        <div className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-10 text-center shadow-sm">
          <h1 className="font-serif text-2xl font-medium text-[var(--text-charcoal)]">Superseded engagement</h1>
          <p className="mt-5 text-sm leading-relaxed text-[var(--text-slate)]">
            This engagement has been superseded by{" "}
            <span className="font-mono font-semibold text-[var(--accent-forest)]">{replacementEngagementCode}</span>.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-slate)]">{message}</p>
          <p className="mt-6 text-xs leading-relaxed text-[var(--text-slate)]">
            Prior versions remain verifiable for audit. Use the consent link from your most recent advisor email.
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

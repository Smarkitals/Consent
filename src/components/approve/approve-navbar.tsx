import { FirmLogoNav } from "@/components/branding/firm-logo";

export function ApproveNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-soft)] bg-[var(--surface-ivory)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center px-6 py-3.5 sm:px-8">
        <FirmLogoNav />
      </div>
    </header>
  );
}

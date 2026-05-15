import { VerifyForm } from "./verify-form";

export const metadata = {
  title: "Public verification",
};

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-[var(--surface-ivory)] px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-xl space-y-8">
        <header className="text-center sm:text-left">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--accent-forest)]">
            Smarkitals Strategist LLP
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[var(--text-charcoal)]">
            Public verification
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
            Confirm that an income tax consent approval exists for the verification code you were issued after
            authorization.
          </p>
        </header>
        <VerifyForm />
      </div>
    </div>
  );
}

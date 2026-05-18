"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { requestClientOtpAction, verifyClientOtpAction } from "@/app/approve/[token]/actions";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { maskEmail } from "@/lib/otp/mask-email";
import { OTP_MAX_ATTEMPTS } from "@/lib/otp/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type OnSuccess = (payload: {
  verificationCode: string | null;
  approvedAt: string;
  approvedDocumentVersion: number;
}) => void;

export function ApproveOtpConsentSection({
  rawToken,
  doc,
  allDeclarationsAccepted,
  onSuccess,
}: {
  rawToken: string;
  doc: EngagementDocumentView;
  allDeclarationsAccepted: boolean;
  onSuccess: OnSuccess;
}) {
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [info, setInfo] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();

  const clientEmail = doc.clientEmail?.trim() || null;
  const masked = clientEmail ? maskEmail(clientEmail) : null;
  const otpDisabled = !allDeclarationsAccepted || !clientEmail;

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  return (
    <section
      id="otp-consent"
      className="scroll-mt-[var(--approve-sticky-nav-height)] border-b border-[var(--border-soft)] bg-[var(--surface-muted)]/25 px-6 py-14 sm:px-8 sm:py-16"
      aria-labelledby="otp-consent-heading"
    >
      <div className="mx-auto max-w-xl">
        <h2 id="otp-consent-heading" className="font-serif text-xl font-medium text-[var(--text-charcoal)] sm:text-2xl">
          Authorise with email verification
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-slate)]">
          After accepting all mandatory declarations, we will send a one-time 6-digit code to your registered email.
          The code expires in 10 minutes. You have up to {OTP_MAX_ATTEMPTS} attempts per code.
        </p>

        {otpDisabled && !clientEmail ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            A valid client email is required on this engagement before verification can proceed.
          </p>
        ) : null}

        {otpDisabled && clientEmail && !allDeclarationsAccepted ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            Complete all mandatory declarations above to enable verification.
          </p>
        ) : null}

        <div className="mt-8 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-6 shadow-sm sm:p-8">
          {masked ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                Verification email
              </p>
              <p className="mt-2 font-mono text-sm text-[var(--text-charcoal)]">{masked}</p>
            </div>
          ) : null}

          <Button
            type="button"
            variant="forest"
            className="mt-6 w-full sm:w-auto"
            disabled={pending || otpDisabled || cooldown > 0}
            onClick={() => {
              setError(null);
              setInfo(null);
              setWarning(null);
              startTransition(async () => {
                const res = await requestClientOtpAction(rawToken);
                if (!res.ok) {
                  setError(res.error);
                  if ("retryAfterSeconds" in res && res.retryAfterSeconds) {
                    setCooldown(res.retryAfterSeconds);
                  }
                  return;
                }
                setInfo(res.message);
                if ("warning" in res && res.warning) setWarning(res.warning);
                setCooldown(60);
              });
            }}
          >
            {pending
              ? "Sending…"
              : cooldown > 0
                ? `Resend available in ${cooldown}s`
                : "Send Verification Code"}
          </Button>

          {info ? <p className="mt-4 text-sm text-[var(--accent-forest)]">{info}</p> : null}
          {warning ? (
            <p className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-sm text-amber-950">
              {warning}
            </p>
          ) : null}

          <form
            className="mt-8 space-y-4 border-t border-[var(--border-soft)] pt-8"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              startTransition(async () => {
                const res = await verifyClientOtpAction(rawToken, otp);
                if (!res.ok) {
                  setError(res.error);
                  return;
                }
                onSuccess({
                  verificationCode: res.verificationCode,
                  approvedAt: res.approvedAt,
                  approvedDocumentVersion: res.approvedDocumentVersion,
                });
                router.refresh();
                document.getElementById("consent-success")?.scrollIntoView({ behavior: "smooth", block: "start" });
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="otp" className="text-[var(--text-charcoal)]">
                Enter 6-digit code
              </Label>
              <Input
                id="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]*"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                disabled={otpDisabled}
                className="border-[var(--border-soft)] bg-white text-center font-mono text-lg tracking-[0.3em]"
              />
            </div>
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            <Button type="submit" variant="forest" disabled={pending || otpDisabled || otp.length !== 6}>
              {pending ? "Verifying…" : "Verify & record consent"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}

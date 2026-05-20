"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { requestClientOtpAction, verifyClientOtpAction } from "@/app/approve/[token]/actions";
import type { EngagementDocumentView } from "@/lib/approve-portal";
import { maskEmail } from "@/lib/otp/mask-email";
import { OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_SECONDS } from "@/lib/otp/constants";
import type { OtpErrorCode } from "@/lib/otp/errors";
import { OTP_ERROR_MESSAGES } from "@/lib/otp/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { cn } from "@/lib/utils";

type OnSuccess = (payload: {
  verificationCode: string | null;
  approvedAt: string;
  approvedDocumentVersion: number;
}) => void;

type OtpPhase = "idle" | "sending" | "sent" | "resending" | "verifying" | "verified";

type StatusMessage = {
  variant: "success" | "error" | "info" | "warning";
  text: string;
};

function resolveOtpErrorMessage(error: string, code?: OtpErrorCode): string {
  if (code && code in OTP_ERROR_MESSAGES) {
    return OTP_ERROR_MESSAGES[code];
  }
  return error;
}

function OtpStatusBanner({ message }: { message: StatusMessage | null }) {
  if (!message) return null;
  const styles = {
    success:
      "border-[var(--accent-forest)]/25 bg-[var(--accent-forest)]/8 text-[var(--text-charcoal)]",
    error: "border-red-200 bg-red-50/90 text-red-900",
    info: "border-[var(--border-soft)] bg-[var(--surface-muted)]/40 text-[var(--text-charcoal)]",
    warning: "border-amber-200/80 bg-amber-50/80 text-amber-950",
  } as const;

  return (
    <div
      role={message.variant === "error" ? "alert" : "status"}
      className={cn("rounded-lg border px-4 py-3 text-sm leading-relaxed", styles[message.variant])}
    >
      {message.text}
    </div>
  );
}

function OtpStatusStack({
  status,
  auxiliary,
}: {
  status: StatusMessage | null;
  auxiliary: string | null;
}) {
  return (
    <div className="space-y-3">
      <OtpStatusBanner message={status} />
      {auxiliary ? (
        <OtpStatusBanner message={{ variant: "warning", text: auxiliary }} />
      ) : null}
    </div>
  );
}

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
  const [phase, setPhase] = useState<OtpPhase>("idle");
  const [cooldown, setCooldown] = useState(0);
  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [auxiliaryWarning, setAuxiliaryWarning] = useState<string | null>(null);
  const [blockedVerify, setBlockedVerify] = useState(false);
  const submitLock = useRef(false);
  const sendLock = useRef(false);

  const clientEmail = doc.clientEmail?.trim() || null;
  const masked = clientEmail ? maskEmail(clientEmail) : null;
  const gateBlocked = !allDeclarationsAccepted || !clientEmail;

  const codeHasBeenSent =
    phase === "sent" || phase === "resending" || phase === "verifying" || phase === "verified";

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  async function sendCode(isResend: boolean) {
    if (gateBlocked) return;
    if (sendLock.current) return;
    if (isResend) {
      if (cooldown > 0 || phase === "resending" || phase === "sending") return;
    } else if (phase === "sending") {
      return;
    }

    sendLock.current = true;
    setPhase(isResend ? "resending" : "sending");
    setStatus(null);
    setAuxiliaryWarning(null);
    setBlockedVerify(false);

    try {
      const res = await requestClientOtpAction(rawToken);
      if (!res.ok) {
        const text = resolveOtpErrorMessage(
          res.error,
          "code" in res ? (res.code as OtpErrorCode) : undefined
        );
        setStatus({ variant: "error", text });
        setPhase(isResend ? "sent" : "idle");
        if ("retryAfterSeconds" in res && res.retryAfterSeconds) {
          setCooldown(res.retryAfterSeconds);
        }
        return;
      }

      setStatus({
        variant: "success",
        text: res.resent ? "Verification code resent to your email." : "Verification code sent to your email.",
      });
      setAuxiliaryWarning(
        "testMode" in res && res.testMode && "warning" in res && res.warning ? res.warning : null
      );
      setPhase("sent");
      setCooldown(OTP_RESEND_COOLDOWN_SECONDS);
      setOtp("");
    } catch {
      setStatus({
        variant: "error",
        text: OTP_ERROR_MESSAGES.OTP_SERVICE_UNAVAILABLE,
      });
      setPhase(isResend ? "sent" : "idle");
    } finally {
      sendLock.current = false;
    }
  }

  const onVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gateBlocked || phase !== "sent" || otp.length !== 6 || blockedVerify) return;
    if (submitLock.current) return;
    submitLock.current = true;
    setPhase("verifying");
    setStatus(null);
    setAuxiliaryWarning(null);

    try {
      const res = await verifyClientOtpAction(rawToken, otp);
      if (!res.ok) {
        const code = "code" in res ? (res.code as OtpErrorCode) : undefined;
        const text = resolveOtpErrorMessage(res.error, code);
        setStatus({ variant: "error", text });
        if (code === "OTP_MAX_ATTEMPTS" || code === "OTP_EXPIRED") {
          setBlockedVerify(true);
          setOtp("");
        }
        setPhase("sent");
        return;
      }

      setPhase("verified");
      setStatus({ variant: "success", text: "Consent recorded successfully." });
      onSuccess({
        verificationCode: res.verificationCode,
        approvedAt: res.approvedAt,
        approvedDocumentVersion: res.approvedDocumentVersion,
      });
      router.refresh();
      document.getElementById("consent-success")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setStatus({
        variant: "error",
        text: OTP_ERROR_MESSAGES.OTP_SERVICE_UNAVAILABLE,
      });
      setPhase("sent");
    } finally {
      submitLock.current = false;
    }
  };

  const showSendButton = phase === "idle" || phase === "sending";
  const sendLocked = phase === "sending" || gateBlocked;
  const verifyDisabled =
    gateBlocked ||
    phase === "verifying" ||
    phase === "verified" ||
    phase === "resending" ||
    blockedVerify ||
    otp.length !== 6;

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

        {gateBlocked && !clientEmail ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            A valid client email is required on this engagement before verification can proceed.
          </p>
        ) : null}

        {gateBlocked && clientEmail && !allDeclarationsAccepted ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
            Complete all mandatory declarations above to enable verification.
          </p>
        ) : null}

        <div className="mt-8 space-y-4">
          <OtpStatusStack status={status} auxiliary={auxiliaryWarning} />

          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-card)] p-6 shadow-sm sm:p-8">
            {masked ? (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-slate)]">
                  Verification email
                </p>
                <p className="mt-2 font-mono text-sm text-[var(--text-charcoal)]">{masked}</p>
              </div>
            ) : null}

            {showSendButton ? (
              <Button
                type="button"
                variant="forest"
                className="mt-6 w-full min-h-[2.75rem] sm:w-auto"
                disabled={sendLocked}
                onClick={() => void sendCode(false)}
              >
                {phase === "sending" ? (
                  <>
                    <LoadingSpinner size="sm" label="Sending verification code" />
                    Sending code...
                  </>
                ) : (
                  "Send Verification Code"
                )}
              </Button>
            ) : null}

            {codeHasBeenSent ? (
              <div className="mt-6 space-y-4 border-t border-[var(--border-soft)] pt-6">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full min-h-[2.75rem] border-[var(--border-soft)] sm:w-auto"
                  disabled={
                    gateBlocked ||
                    cooldown > 0 ||
                    phase === "resending" ||
                    phase === "verifying" ||
                    phase === "verified"
                  }
                  onClick={() => void sendCode(true)}
                >
                  {phase === "resending" ? (
                    <>
                      <LoadingSpinner size="sm" label="Resending verification code" />
                      Resending code...
                    </>
                  ) : cooldown > 0 ? (
                    `Resend code in ${cooldown}s`
                  ) : (
                    "Resend Code"
                  )}
                </Button>

                {blockedVerify ? (
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    Request a new verification code above to continue.
                  </p>
                ) : null}

                <form className="space-y-4 pt-2" onSubmit={(e) => void onVerifySubmit(e)}>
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
                      disabled={
                        gateBlocked ||
                        blockedVerify ||
                        phase === "verifying" ||
                        phase === "verified" ||
                        phase === "resending"
                      }
                      className="border-[var(--border-soft)] bg-white text-center font-mono text-lg tracking-[0.3em]"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="forest"
                    className="min-h-[2.75rem] w-full sm:w-auto"
                    disabled={verifyDisabled}
                  >
                    {phase === "verifying" ? (
                      <>
                        <LoadingSpinner size="sm" label="Verifying code" />
                        Verifying...
                      </>
                    ) : phase === "verified" ? (
                      "Consent recorded"
                    ) : (
                      "Verify & record consent"
                    )}
                  </Button>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

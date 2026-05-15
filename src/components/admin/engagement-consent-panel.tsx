"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ConsentEmailStatus } from "@prisma/client";
import {
  ensureEngagementConsentLinkAction,
  resendEngagementConsentEmailAction,
  sendEngagementConsentEmailAction,
} from "@/lib/actions/consent-email";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ConsentEmailStatusBadge } from "@/components/admin/consent-email-status-badge";

export function EngagementConsentPanel({
  engagementId,
  locked,
  hasRenderedLetter,
  consentEmail,
  consentEmailStatus,
  consentEmailSentAt,
  consentEmailError,
  initialCopyUrl,
}: {
  engagementId: string;
  locked: boolean;
  hasRenderedLetter: boolean;
  consentEmail: string | null;
  consentEmailStatus: ConsentEmailStatus;
  consentEmailSentAt: string | null;
  consentEmailError: string | null;
  initialCopyUrl: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(initialCopyUrl);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const copyUrl = url ?? initialCopyUrl;
  const canSend = Boolean(hasRenderedLetter && consentEmail);
  const canResend =
    canSend &&
    (consentEmailStatus === "SENT" ||
      consentEmailStatus === "FAILED" ||
      consentEmailStatus === "TEST_MODE");

  if (locked) {
    return (
      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
        Consent email controls are disabled — this engagement is approved and locked.
      </p>
    );
  }

  function handleSend(action: typeof sendEngagementConsentEmailAction) {
    setError(null);
    setWarning(null);
    startTransition(async () => {
      const res = await action(engagementId);
      if (!res.ok) {
        setError(res.error);
        if ("url" in res && res.url) {
          setUrl(res.url);
          if ("expiresAt" in res && res.expiresAt) setExpiresAt(res.expiresAt);
        }
        router.refresh();
        return;
      }
      setUrl(res.url);
      setExpiresAt(res.expiresAt);
      if ("warning" in res && res.warning) setWarning(res.warning);
      router.refresh();
    });
  }

  const showTestWarning = Boolean(warning) || consentEmailStatus === "TEST_MODE";

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">Email status</span>
          <ConsentEmailStatusBadge status={consentEmailStatus} />
        </div>
        {consentEmail ? (
          <p className="text-sm text-[var(--text-charcoal)]">
            <span className="text-[var(--text-muted)]">To:</span> {consentEmail}
          </p>
        ) : (
          <p className="text-sm text-amber-800">Add a valid client email on the engagement form before sending.</p>
        )}
        {consentEmailSentAt ? (
          <p className="text-xs text-[var(--text-muted)]">
            Last sent at {new Date(consentEmailSentAt).toLocaleString()}
          </p>
        ) : consentEmailStatus === "TEST_MODE" ? (
          <p className="text-xs text-[var(--text-muted)]">Not sent — test mode only (see warning below).</p>
        ) : null}
      </div>

      {consentEmailError && consentEmailStatus !== "SENT" ? (
        <p className="rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-sm text-red-900">
          {consentEmailError}
        </p>
      ) : null}

      {showTestWarning ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-2 text-sm text-amber-950">
          {warning ?? "Resend API key missing. Email was not sent."}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="forest"
          disabled={pending || !canSend}
          onClick={() => handleSend(sendEngagementConsentEmailAction)}
        >
          Send Consent Email
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !canResend}
          onClick={() => handleSend(resendEngagementConsentEmailAction)}
        >
          Resend Email
        </Button>
        <CopyLinkButton url={copyUrl} label="Copy Consent Link" />
        {!copyUrl ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending || !hasRenderedLetter}
            onClick={() => {
              setError(null);
              setWarning(null);
              startTransition(async () => {
                const res = await ensureEngagementConsentLinkAction(engagementId);
                if (!res.ok) {
                  setError(res.error);
                  return;
                }
                setUrl(res.url);
                setExpiresAt(res.expiresAt);
                router.refresh();
              });
            }}
          >
            Generate link
          </Button>
        ) : null}
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      {copyUrl ? (
        <div className="space-y-3 rounded-xl border border-[var(--border-soft)] bg-white/90 p-5 shadow-sm">
          <div className="text-sm font-medium text-[var(--text-charcoal)]">
            Secure consent link <span className="font-normal text-[var(--text-muted)]">(/approve/[token])</span>
          </div>
          <Input readOnly value={copyUrl} className="border-[var(--border-soft)] font-mono text-xs" />
          {expiresAt ? (
            <p className="text-xs text-[var(--text-muted)]">Link expires {new Date(expiresAt).toLocaleString()}</p>
          ) : null}
        </div>
      ) : null}

      {!hasRenderedLetter ? (
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          Save the engagement letter before sending email or generating a consent link.
        </p>
      ) : null}
    </div>
  );
}

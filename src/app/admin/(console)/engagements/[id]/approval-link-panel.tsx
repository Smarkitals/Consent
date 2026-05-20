"use client";

import { EngagementStatus } from "@/lib/engagement-status";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createApprovalLinkAction,
  publishConsentRequestAction,
  resendConsentEmailAction,
  revokeOpenTokensAction,
} from "@/lib/actions/approval-token";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CopyLinkButton } from "@/components/copy-link-button";

export function ApprovalLinkPanel({
  engagementId,
  locked,
  requiresFilingSummary,
  readyToPublish,
  status,
  initialCopyUrl,
}: {
  engagementId: string;
  locked: boolean;
  requiresFilingSummary: boolean;
  readyToPublish: boolean;
  status: EngagementStatus;
  initialCopyUrl: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(initialCopyUrl);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  if (locked) {
    return (
      <p className="text-sm leading-relaxed text-[var(--text-muted)]">
        Consent links are closed for this engagement — the client record is approved and locked.
      </p>
    );
  }

  const canPublish =
    readyToPublish &&
    (status === EngagementStatus.DRAFT ||
      status === EngagementStatus.REJECTED ||
      status === EngagementStatus.SENT);
  const awaiting = status === EngagementStatus.SENT;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="forest"
          disabled={pending || !canPublish}
          onClick={() => {
            setError(null);
            setNotice(null);
            startTransition(async () => {
              const res = await publishConsentRequestAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                if ("url" in res && res.url) {
                  setUrl(res.url);
                  if ("expiresAt" in res && res.expiresAt) setExpiresAt(res.expiresAt);
                }
                return;
              }
              setUrl(res.url);
              setExpiresAt(res.expiresAt);
              if (res.emailNotice) setNotice(res.emailNotice);
              router.refresh();
            });
          }}
        >
          Send consent request
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !awaiting || !readyToPublish}
          onClick={() => {
            setError(null);
            setNotice(null);
            startTransition(async () => {
              const res = await createApprovalLinkAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                if ("url" in res && res.url) {
                  setUrl(res.url);
                  if ("expiresAt" in res && res.expiresAt) setExpiresAt(res.expiresAt);
                }
                return;
              }
              setUrl(res.url);
              setExpiresAt(res.expiresAt);
              if (res.emailNotice) setNotice(res.emailNotice);
              router.refresh();
            });
          }}
        >
          Rotate link & email
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !awaiting}
          onClick={() => {
            setError(null);
            setNotice(null);
            startTransition(async () => {
              const res = await resendConsentEmailAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              if (res.emailNotice) setNotice(res.emailNotice);
              router.refresh();
            });
          }}
        >
          Resend email
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            setError(null);
            setNotice(null);
            startTransition(async () => {
              const res = await revokeOpenTokensAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              setUrl(null);
              setExpiresAt(null);
              router.refresh();
            });
          }}
        >
          Revoke open links
        </Button>
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {notice ? (
        <p className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-muted)] px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {notice}
        </p>
      ) : null}

      {(url || initialCopyUrl) && (
        <div className="space-y-3 rounded-xl border border-[var(--border-soft)] bg-white/90 p-5 shadow-sm">
          <div className="text-sm font-medium text-[var(--text-charcoal)]">Approval link (staff copy)</div>
          <Input readOnly value={url ?? initialCopyUrl ?? ""} className="font-mono text-xs border-[var(--border-soft)]" />
          <div className="flex flex-wrap items-center gap-3">
            <CopyLinkButton url={url ?? initialCopyUrl} label="Copy link" />
            {expiresAt ? (
              <span className="text-xs text-[var(--text-muted)]">Expires {new Date(expiresAt).toLocaleString()}</span>
            ) : null}
          </div>
        </div>
      )}

      {!readyToPublish ? (
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          {requiresFilingSummary
            ? "Save the rendered engagement letter and complete the filing summary before sending a consent request."
            : "Save the rendered GST engagement letter before sending a consent request."}
        </p>
      ) : null}
    </div>
  );
}

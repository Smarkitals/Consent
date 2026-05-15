"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ensureEngagementConsentLinkAction,
  resendEngagementConsentEmailAction,
  sendEngagementConsentEmailAction,
} from "@/lib/actions/consent-email";
import { Button } from "@/components/ui/button";
import { CopyLinkButton } from "@/components/copy-link-button";

export function ClientEngagementRowActions({
  engagementId,
  hasRenderedLetter,
  consentEmail,
}: {
  engagementId: string;
  hasRenderedLetter: boolean;
  consentEmail: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copyUrl, setCopyUrl] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        <Link href={`/admin/engagements/${engagementId}`}>
          <Button type="button" variant="outline" size="sm" className="border-[var(--border-soft)]">
            Open
          </Button>
        </Link>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || !hasRenderedLetter}
          className="border-[var(--border-soft)]"
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await ensureEngagementConsentLinkAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              setCopyUrl(res.url);
              router.refresh();
            });
          }}
        >
          Copy link
        </Button>
        <Button
          type="button"
          variant="forest"
          size="sm"
          disabled={pending || !hasRenderedLetter || !consentEmail}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await sendEngagementConsentEmailAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                if ("url" in res && res.url) setCopyUrl(res.url);
                router.refresh();
                return;
              }
              setCopyUrl(res.url);
              router.refresh();
            });
          }}
        >
          Send email
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending || !hasRenderedLetter || !consentEmail}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await resendEngagementConsentEmailAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              router.refresh();
            });
          }}
        >
          Resend
        </Button>
      </div>
      {copyUrl ? <CopyLinkButton url={copyUrl} label="Copy consent link" /> : null}
      {error ? <p className="max-w-xs text-right text-xs text-red-700">{error}</p> : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ConsentEmailStatus } from "@prisma/client";
import {
  ensureEngagementConsentLinkAction,
  resendEngagementConsentEmailAction,
  sendEngagementConsentEmailAction,
} from "@/lib/actions/consent-email";
import { Button } from "@/components/ui/button";

export function EngagementTableActions({
  engagementId,
  hasRenderedLetter,
  consentEmail,
  consentEmailStatus,
}: {
  engagementId: string;
  hasRenderedLetter: boolean;
  consentEmail: string | null;
  consentEmailStatus: ConsentEmailStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canEmail = hasRenderedLetter && Boolean(consentEmail);
  const showResend =
    consentEmailStatus === "SENT" ||
    consentEmailStatus === "FAILED" ||
    consentEmailStatus === "TEST_MODE";

  return (
    <div className="flex min-w-[12rem] flex-col items-end gap-1.5">
      <div className="flex flex-wrap justify-end gap-1.5">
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
              await navigator.clipboard.writeText(res.url);
              router.refresh();
            });
          }}
        >
          Copy link
        </Button>
        {showResend ? (
          <Button
            type="button"
            variant="forest"
            size="sm"
            disabled={pending || !canEmail}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const res = await resendEngagementConsentEmailAction(engagementId);
                if (!res.ok) setError(res.error);
                else router.refresh();
              });
            }}
          >
            Resend
          </Button>
        ) : (
          <Button
            type="button"
            variant="forest"
            size="sm"
            disabled={pending || !canEmail}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const res = await sendEngagementConsentEmailAction(engagementId);
                if (!res.ok) setError(res.error);
                else router.refresh();
              });
            }}
          >
            Send email
          </Button>
        )}
      </div>
      {error ? <p className="max-w-[14rem] text-right text-[10px] leading-snug text-red-700">{error}</p> : null}
    </div>
  );
}

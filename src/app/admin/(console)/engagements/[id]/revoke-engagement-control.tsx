"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { revokeEngagementAction } from "@/lib/actions/engagement-lifecycle";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function RevokeEngagementControl({
  engagementId,
  disabled,
  disabledReason,
}: {
  engagementId: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        className="border-red-200 text-red-900 hover:bg-red-50"
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        onClick={() => setOpen(true)}
      >
        Revoke engagement
      </Button>
    );
  }

  return (
    <div className="rounded-xl border border-red-200 bg-red-50/30 p-5">
      <p className="text-sm font-medium text-red-950">Revoke this engagement</p>
      <p className="mt-2 text-xs leading-relaxed text-red-900/85">
        This records an administrative revocation. Agreements, OTP logs, and audit trails are preserved. Open consent
        links will stop working.
      </p>
      <label className="mt-4 block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
        Reason (required)
      </label>
      <Textarea
        value={reason}
        onChange={(ev) => setReason(ev.target.value)}
        className="mt-2 min-h-[88px] border-[var(--border-soft)]"
        placeholder="e.g. Client requested withdrawal; incorrect party; duplicate issue…"
      />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            setOpen(false);
            setError(null);
            setReason("");
          }}
        >
          Cancel
        </Button>
        <Button
          type="button"
          className="bg-red-800 text-white hover:bg-red-900"
          disabled={pending || reason.trim().length < 3}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              const res = await revokeEngagementAction({ engagementId, reason });
              if (!res.ok) {
                setError(res.error);
                return;
              }
              setOpen(false);
              setReason("");
              router.refresh();
            });
          }}
        >
          Confirm revoke
        </Button>
      </div>
      {error ? <p className="mt-3 text-xs text-red-800">{error}</p> : null}
    </div>
  );
}

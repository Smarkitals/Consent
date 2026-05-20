"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { replaceApprovedEngagementAction } from "@/lib/actions/engagement-lifecycle";
import { ReplaceEngagementDialog } from "@/components/admin/replace-engagement-dialog";
import { Button } from "@/components/ui/button";

export function ReplaceEngagementButton({
  engagementId,
  engagementCode,
  disabled,
  disabledReason,
}: {
  engagementId: string;
  engagementCode: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="border-[var(--border-soft)]"
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        onClick={() => setOpen(true)}
      >
        Replace engagement
      </Button>
      <ReplaceEngagementDialog
        open={open}
        onClose={() => setOpen(false)}
        engagementCode={engagementCode}
        onConfirm={async () => {
          setError(null);
          return new Promise<{ ok: boolean; error?: string }>((resolve) => {
            startTransition(async () => {
              const res = await replaceApprovedEngagementAction(engagementId);
              if (!res.ok) {
                setError(res.error);
                resolve(res);
                return;
              }
              router.push(`/admin/engagements/${res.successorId}`);
              router.refresh();
              resolve(res);
            });
          });
        }}
      />
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
      <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
        Duplicates agreement data into a new draft with the next version number. The approved record remains on file.
      </p>
    </div>
  );
}

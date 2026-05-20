"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { replaceApprovedEngagementAction } from "@/lib/actions/engagement-lifecycle";
import { Button } from "@/components/ui/button";

export function ReplaceEngagementButton({
  engagementId,
  disabled,
}: {
  engagementId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="border-[var(--border-soft)]"
        disabled={pending || disabled}
        onClick={() => {
          if (
            typeof window !== "undefined" &&
            !window.confirm(
              "Create a new engagement version from this approved record? The current engagement will be marked superseded and become immutable. Open links for this engagement will stop working."
            )
          ) {
            return;
          }
          setError(null);
          startTransition(async () => {
            const res = await replaceApprovedEngagementAction(engagementId);
            if (!res.ok) {
              setError(res.error);
              return;
            }
            router.push(`/admin/engagements/${res.successorId}`);
            router.refresh();
          });
        }}
      >
        Replace engagement
      </Button>
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
      <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
        Duplicates agreement data into a new engagement (draft) with the next version number. The approved record stays
        on file for audit and downloads.
      </p>
    </div>
  );
}

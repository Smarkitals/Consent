"use client";

import { useRouter } from "next/navigation";
import { archiveEngagementAction } from "@/lib/actions/archive";
import { ArchiveRecordButton } from "@/components/admin/archive-record-button";

export function ArchiveEngagementButton({
  engagementId,
  engagementCode,
  canArchive,
  blockReason,
}: {
  engagementId: string;
  engagementCode: string;
  canArchive: boolean;
  blockReason?: string;
}) {
  const router = useRouter();

  if (!canArchive) return null;

  return (
    <ArchiveRecordButton
      title="Archive engagement?"
      description={`Engagement ${engagementCode} will be hidden from active lists. Signed agreements, OTP logs, and audit events are preserved.`}
      disabled={!canArchive}
      disabledReason={blockReason}
      onArchive={async (reason) => {
        const res = await archiveEngagementAction(engagementId, { reason });
        if (res.ok) {
          router.push("/admin/engagements?view=archived");
          router.refresh();
        }
        return res;
      }}
    />
  );
}

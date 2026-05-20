"use client";

import { useRouter } from "next/navigation";
import { archiveClientAction } from "@/lib/actions/archive";
import { ArchiveRecordButton } from "@/components/admin/archive-record-button";

export function ArchiveClientButton({
  clientId,
  clientCode,
  canArchive,
  blockReason,
}: {
  clientId: string;
  clientCode: string;
  canArchive: boolean;
  blockReason?: string;
}) {
  const router = useRouter();

  if (!canArchive) return null;

  return (
    <ArchiveRecordButton
      title="Archive client?"
      description={`Client ${clientCode} and any non-approved draft engagements will be moved to the archived view. Approved engagements must stay active.`}
      disabled={!canArchive}
      disabledReason={blockReason}
      onArchive={async (reason) => {
        const res = await archiveClientAction(clientId, { reason });
        if (res.ok) {
          router.push("/admin/clients?view=archived");
          router.refresh();
        }
        return res;
      }}
    />
  );
}

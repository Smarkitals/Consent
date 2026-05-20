"use client";

import { useState } from "react";
import { ArchiveConfirmDialog } from "@/components/admin/archive-confirm-dialog";
import { Button } from "@/components/ui/button";

export function ArchiveRecordButton({
  label = "Archive",
  title,
  description,
  disabled,
  disabledReason,
  onArchive,
}: {
  label?: string;
  title: string;
  description: string;
  disabled?: boolean;
  disabledReason?: string;
  onArchive: (reason: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="border-[var(--border-soft)] text-[var(--text-muted)]"
        disabled={disabled}
        title={disabled ? disabledReason : undefined}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <ArchiveConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        onConfirm={onArchive}
      />
    </>
  );
}

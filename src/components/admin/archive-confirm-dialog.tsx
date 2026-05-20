"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ArchiveConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: (reason: string) => Promise<{ ok: boolean; error?: string }>;
};

export function ArchiveConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Archive",
  onConfirm,
}: ArchiveConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      setReason("");
      setError(null);
    }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="w-[min(100%,28rem)] max-w-lg rounded-xl border border-[var(--border-soft)] bg-[var(--surface-ivory)] p-0 shadow-xl backdrop:bg-black/40"
      onClose={() => onClose()}
    >
      <form
        method="dialog"
        className="p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const res = await onConfirm(reason.trim());
            if (!res.ok) {
              setError(res.error ?? "Could not archive");
              return;
            }
            onClose();
          });
        }}
      >
        <h2 className="font-serif text-xl font-medium text-[var(--text-charcoal)]">{title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          Records are not deleted. Audit logs, OTP history, and signed agreements stay on file. Archived items
          appear only under the Archived view.
        </p>

        <div className="mt-5 space-y-2">
          <Label htmlFor="archive-reason" className="text-[var(--text-charcoal)]">
            Reason for archiving <span className="text-red-600">*</span>
          </Label>
          <Textarea
            id="archive-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            required
            minLength={3}
            disabled={pending}
            placeholder="e.g. Created in error, duplicate draft, client withdrawn before consent"
            className="border-[var(--border-soft)] bg-white text-sm"
          />
        </div>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="border-[var(--border-soft)]"
            disabled={pending}
            onClick={() => onClose()}
          >
            Cancel
          </Button>
          <Button type="submit" variant="forest" disabled={pending || reason.trim().length < 3}>
            {pending ? "Archiving…" : confirmLabel}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

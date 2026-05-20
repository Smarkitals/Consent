"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

type ReplaceEngagementDialogProps = {
  open: boolean;
  onClose: () => void;
  engagementCode: string;
  onConfirm: () => Promise<{ ok: boolean; error?: string }>;
};

export function ReplaceEngagementDialog({
  open,
  onClose,
  engagementCode,
  onConfirm,
}: ReplaceEngagementDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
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
            const res = await onConfirm();
            if (!res.ok) {
              setError(res.error ?? "Could not replace engagement");
              return;
            }
            onClose();
          });
        }}
      >
        <h2 className="font-serif text-xl font-medium text-[var(--text-charcoal)]">Replace engagement?</h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
          A new engagement ID will be created from approved record{" "}
          <span className="font-mono text-[var(--text-charcoal)]">{engagementCode}</span>. The current version becomes
          superseded and stays immutable for audit and PDF downloads.
        </p>
        <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
          Open consent links for this version will stop working. The successor starts as Draft for your corrections.
        </p>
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
          <Button type="submit" variant="forest" disabled={pending}>
            {pending ? "Creating…" : "Replace engagement"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

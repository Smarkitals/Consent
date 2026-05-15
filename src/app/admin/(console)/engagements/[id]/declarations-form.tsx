"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateEngagementDeclarationsAction } from "@/lib/actions/engagements";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function DeclarationsForm({
  engagementId,
  locked,
  riskDeclarationText,
  clientAuthorizationText,
}: {
  engagementId: string;
  locked: boolean;
  riskDeclarationText: string;
  clientAuthorizationText: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (locked) {
    return (
      <div className="space-y-4 text-sm text-slate-700">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Risk declaration</div>
          <p className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3">
            {riskDeclarationText || "—"}
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Client authorization</div>
          <p className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3">
            {clientAuthorizationText || "—"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const res = await updateEngagementDeclarationsAction(engagementId, {
            riskDeclarationText: String(fd.get("riskDeclarationText") ?? ""),
            clientAuthorizationText: String(fd.get("clientAuthorizationText") ?? ""),
          });
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="riskDeclarationText">Risk declaration</Label>
        <Textarea
          id="riskDeclarationText"
          name="riskDeclarationText"
          required
          defaultValue={riskDeclarationText}
          rows={6}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="clientAuthorizationText">Client authorization</Label>
        <Textarea
          id="clientAuthorizationText"
          name="clientAuthorizationText"
          required
          defaultValue={clientAuthorizationText}
          rows={6}
        />
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save declarations"}
      </Button>
    </form>
  );
}

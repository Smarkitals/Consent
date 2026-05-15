"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { upsertFilingSummaryAction } from "@/lib/actions/filing-summary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type FilingSummaryDraft = {
  regime: string;
  grossTotalIncome: string;
  totalDeductions: string;
  taxableIncome: string;
  taxPayable: string;
  taxesPaid: string;
  refundDue: string;
  balancePayable: string;
  notes: string;
};

export function FilingSummaryForm({
  engagementId,
  locked,
  initial,
}: {
  engagementId: string;
  locked: boolean;
  initial: FilingSummaryDraft;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (locked) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Filing summary is locked after client approval.
      </div>
    );
  }

  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const res = await upsertFilingSummaryAction(engagementId, {
            regime: String(fd.get("regime") ?? ""),
            grossTotalIncome: String(fd.get("grossTotalIncome") ?? ""),
            totalDeductions: String(fd.get("totalDeductions") ?? ""),
            taxableIncome: String(fd.get("taxableIncome") ?? ""),
            taxPayable: String(fd.get("taxPayable") ?? ""),
            taxesPaid: String(fd.get("taxesPaid") ?? ""),
            refundDue: String(fd.get("refundDue") ?? ""),
            balancePayable: String(fd.get("balancePayable") ?? ""),
            notes: String(fd.get("notes") ?? ""),
          });
          if (!res.ok) {
            setError(res.error);
            return;
          }
          router.refresh();
        });
      }}
    >
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="regime">Regime</Label>
        <Input id="regime" name="regime" placeholder="Old / New" defaultValue={initial.regime} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="grossTotalIncome">Gross total income</Label>
        <Input id="grossTotalIncome" name="grossTotalIncome" defaultValue={initial.grossTotalIncome} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="totalDeductions">Total deductions</Label>
        <Input id="totalDeductions" name="totalDeductions" defaultValue={initial.totalDeductions} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="taxableIncome">Taxable income</Label>
        <Input id="taxableIncome" name="taxableIncome" defaultValue={initial.taxableIncome} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="taxPayable">Tax payable</Label>
        <Input id="taxPayable" name="taxPayable" defaultValue={initial.taxPayable} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="taxesPaid">Taxes paid</Label>
        <Input id="taxesPaid" name="taxesPaid" defaultValue={initial.taxesPaid} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="refundDue">Refund due</Label>
        <Input id="refundDue" name="refundDue" defaultValue={initial.refundDue} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="balancePayable">Balance payable</Label>
        <Input id="balancePayable" name="balancePayable" defaultValue={initial.balancePayable} />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" defaultValue={initial.notes} />
      </div>
      {error ? <p className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save filing summary"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { verifyPublicCodeAction } from "@/lib/actions/verify-public";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function VerifyForm() {
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof verifyPublicCodeAction>> | null>(null);

  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader>
        <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Verify an approval</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">
          Enter the verification code issued after OTP authorization. Only limited confirmation details are shown
          here by design.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            setResult(null);
            startTransition(async () => {
              const res = await verifyPublicCodeAction(code);
              if (!res.ok) {
                setError(res.error);
                return;
              }
              setResult(res);
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="code" className="text-[var(--text-charcoal)]">
              Verification code
            </Label>
            <Input
              id="code"
              name="code"
              className="border-[var(--border-soft)] font-mono uppercase"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              autoComplete="off"
            />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" variant="forest" disabled={pending}>
            {pending ? "Checking…" : "Verify"}
          </Button>
        </form>
        {result && result.ok ? (
          <div className="mt-8 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-muted)]/60 p-5 text-sm text-[var(--text-charcoal)]">
            <div className="font-serif text-lg font-medium text-[var(--accent-forest)]">Verified on file</div>
            <div className="mt-4 space-y-2 text-[var(--text-muted)]">
              <div>
                <span className="text-[var(--text-charcoal)]">Client:</span> {result.clientName}
              </div>
              <div>
                <span className="text-[var(--text-charcoal)]">Assessment year:</span> {result.assessmentYear}
              </div>
              <div>
                <span className="text-[var(--text-charcoal)]">Approved at:</span>{" "}
                {new Date(result.approvedAt).toLocaleString()}
              </div>
              <div>
                <span className="text-[var(--text-charcoal)]">Document version:</span> {result.documentVersion}
              </div>
              <div>
                <span className="text-[var(--text-charcoal)]">Status:</span> {result.approvalStatus}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

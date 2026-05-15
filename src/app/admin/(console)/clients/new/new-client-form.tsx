"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClientAction } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function NewClientForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader>
        <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">New client</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">
          A unique client ID (SSLLP-####) is assigned automatically on save.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startTransition(async () => {
              const res = await createClientAction({
                name: String(fd.get("name") ?? ""),
                email: String(fd.get("email") ?? ""),
                phone: fd.get("phone") ? String(fd.get("phone")) : null,
                pan: fd.get("pan") ? String(fd.get("pan")) : null,
                address: fd.get("address") ? String(fd.get("address")) : null,
              });
              if (!res.ok) {
                setError(res.error);
                return;
              }
              router.push(`/admin/clients/${res.id}`);
              router.refresh();
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Legal name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Mobile</Label>
              <Input id="phone" name="phone" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pan">PAN</Label>
              <Input id="pan" name="pan" maxLength={10} className="uppercase" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" />
            </div>
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" variant="forest" disabled={pending}>
            {pending ? "Saving…" : "Create client"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

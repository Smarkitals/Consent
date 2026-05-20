"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateClientAction } from "@/lib/actions/clients";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Client = {
  id: string;
  clientCode: string;
  name: string;
  email: string;
  phone: string | null;
  pan: string | null;
  address: string | null;
};

export function EditClientForm({ client, readOnly = false }: { client: Client; readOnly?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader>
        <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Edit client profile</CardTitle>
        <CardDescription className="text-[var(--text-muted)]">
          {readOnly
            ? "Archived clients are read-only. Master details are preserved for audit."
            : "Client ID is system-assigned and cannot be changed."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={readOnly ? (e) => e.preventDefault() : (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startTransition(async () => {
              const res = await updateClientAction(client.id, {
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
              router.refresh();
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clientCode">Client ID</Label>
              <Input id="clientCode" readOnly value={client.clientCode} className="font-mono bg-[var(--surface-muted)]/40" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Legal name</Label>
              <Input id="name" name="name" required readOnly={readOnly} defaultValue={client.name} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required readOnly={readOnly} defaultValue={client.email} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Mobile</Label>
              <Input id="phone" name="phone" readOnly={readOnly} defaultValue={client.phone ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pan">PAN</Label>
              <Input id="pan" name="pan" maxLength={10} readOnly={readOnly} className="uppercase" defaultValue={client.pan ?? ""} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" readOnly={readOnly} defaultValue={client.address ?? ""} />
            </div>
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          {!readOnly ? (
            <Button type="submit" variant="forest" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

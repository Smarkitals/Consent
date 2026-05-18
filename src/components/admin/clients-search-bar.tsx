"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ClientsSearchBar({ initialQuery }: { initialQuery?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQuery ?? "");
  const [pending, startTransition] = useTransition();

  const apply = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const trimmed = value.trim();
      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      const qs = params.toString();
      startTransition(() => {
        router.push(qs ? `/admin/clients?${qs}` : "/admin/clients");
      });
    },
    [router, searchParams]
  );

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        apply(q);
      }}
    >
      <Input
        type="search"
        placeholder="Search by client name or PAN…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-md border-[var(--border-soft)] bg-white"
        aria-label="Search clients"
      />
      <Button type="submit" variant="forest" size="sm" disabled={pending}>
        {pending ? "Searching…" : "Search"}
      </Button>
      {initialQuery ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[var(--border-soft)]"
          disabled={pending}
          onClick={() => {
            setQ("");
            apply("");
          }}
        >
          Clear
        </Button>
      ) : null}
    </form>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AUDIT_EVENT_FILTER_OPTIONS } from "@/lib/audit-events";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Option = { id: string; label: string };

export function AuditFiltersForm({
  clients,
  engagements,
  staff,
}: {
  clients: Option[];
  engagements: { id: string; label: string }[];
  staff: Option[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const current = {
    clientId: searchParams.get("clientId") ?? "",
    engagementId: searchParams.get("engagementId") ?? "",
    eventType: searchParams.get("eventType") ?? "",
    performedBy: searchParams.get("performedBy") ?? "",
    from: searchParams.get("from") ?? "",
    to: searchParams.get("to") ?? "",
  };

  return (
    <form
      className="grid gap-4 rounded-xl border border-[var(--border-soft)] bg-white/80 p-5 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const params = new URLSearchParams();
        Array.from(fd.entries()).forEach(([key, value]) => {
          const v = String(value).trim();
          if (v) params.set(key, v);
        });
        router.push(`/admin/audit?${params.toString()}`);
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="clientId" className="text-xs text-[var(--text-muted)]">
          Client
        </Label>
        <select
          id="clientId"
          name="clientId"
          defaultValue={current.clientId}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        >
          <option value="">All clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="engagementId" className="text-xs text-[var(--text-muted)]">
          Engagement
        </Label>
        <select
          id="engagementId"
          name="engagementId"
          defaultValue={current.engagementId}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        >
          <option value="">All engagements</option>
          {engagements.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="eventType" className="text-xs text-[var(--text-muted)]">
          Event type
        </Label>
        <select
          id="eventType"
          name="eventType"
          defaultValue={current.eventType}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        >
          {AUDIT_EVENT_FILTER_OPTIONS.map((o) => (
            <option key={o.value || "all"} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="performedBy" className="text-xs text-[var(--text-muted)]">
          Performed by
        </Label>
        <select
          id="performedBy"
          name="performedBy"
          defaultValue={current.performedBy}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        >
          <option value="">Anyone</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="from" className="text-xs text-[var(--text-muted)]">
          From date
        </Label>
        <input
          id="from"
          name="from"
          type="date"
          defaultValue={current.from}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="to" className="text-xs text-[var(--text-muted)]">
          To date
        </Label>
        <input
          id="to"
          name="to"
          type="date"
          defaultValue={current.to}
          className="w-full rounded-md border border-[var(--border-soft)] bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-3">
        <Button type="submit" variant="forest" size="sm">
          Apply filters
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[var(--border-soft)]"
          onClick={() => router.push("/admin/audit")}
        >
          Clear
        </Button>
      </div>
    </form>
  );
}

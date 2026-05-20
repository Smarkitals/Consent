"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import type { ArchiveView } from "@/lib/record-protection";

export function ListViewToggle({
  basePath,
  activeLabel = "Active",
  archivedLabel = "Archived",
}: {
  basePath: "/admin/clients" | "/admin/engagements";
  activeLabel?: string;
  archivedLabel?: string;
}) {
  const searchParams = useSearchParams();
  const view = (searchParams.get("view") === "archived" ? "archived" : "active") as ArchiveView;

  const makeHref = (next: ArchiveView) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "archived") params.set("view", "archived");
    else params.delete("view");
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div
      className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white/80 p-0.5"
      role="tablist"
      aria-label="Record view"
    >
      <Link
        href={makeHref("active")}
        role="tab"
        aria-selected={view === "active"}
        className={cn(
          "rounded-md px-3 py-1.5 text-xs font-medium transition",
          view === "active"
            ? "bg-[var(--accent-forest)] text-white"
            : "text-[var(--text-muted)] hover:text-[var(--text-charcoal)]"
        )}
      >
        {activeLabel}
      </Link>
      <Link
        href={makeHref("archived")}
        role="tab"
        aria-selected={view === "archived"}
        className={cn(
          "rounded-md px-3 py-1.5 text-xs font-medium transition",
          view === "archived"
            ? "bg-[var(--accent-forest)] text-white"
            : "text-[var(--text-muted)] hover:text-[var(--text-charcoal)]"
        )}
      >
        {archivedLabel}
      </Link>
    </div>
  );
}

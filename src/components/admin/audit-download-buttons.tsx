"use client";

import { Button } from "@/components/ui/button";

export function AuditDownloadButtons({ queryString }: { queryString?: string }) {
  const qs = queryString?.trim() ? `?${queryString.trim()}` : "";

  return (
    <div className="flex flex-wrap gap-2">
      <a href={`/api/admin/audit/download/csv${qs}`}>
        <Button type="button" variant="outline" size="sm" className="border-[var(--border-soft)]">
          Download CSV
        </Button>
      </a>
      <a href={`/api/admin/audit/download/pdf${qs}`} target="_blank" rel="noopener noreferrer">
        <Button type="button" variant="outline" size="sm" className="border-[var(--border-soft)]">
          Download PDF
        </Button>
      </a>
    </div>
  );
}

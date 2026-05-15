"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyLinkButton({ url, label = "Copy link" }: { url: string | null; label?: string }) {
  const [state, setState] = useState<"idle" | "copied">("idle");

  if (!url) {
    return (
      <span className="text-xs leading-snug text-[var(--text-muted)]">
        Link not retained (set <span className="font-mono">CONSENT_INVITE_SECRET</span>) — open the engagement to
        copy a freshly issued URL.
      </span>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0 border-[var(--border-soft)] text-[var(--text-charcoal)]"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setState("copied");
        setTimeout(() => setState("idle"), 2200);
      }}
    >
      {state === "copied" ? "Copied" : label}
    </Button>
  );
}

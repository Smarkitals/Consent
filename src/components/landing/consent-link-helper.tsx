"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Extract token from full URL, path, or raw token string. */
export function extractConsentToken(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fromPath = trimmed.match(/\/approve\/([^/?#\s]+)/i);
  if (fromPath?.[1]) {
    try {
      return decodeURIComponent(fromPath[1]);
    } catch {
      return fromPath[1];
    }
  }

  try {
    const u = new URL(trimmed);
    const parts = u.pathname.split("/").filter(Boolean);
    const i = parts.indexOf("approve");
    if (i !== -1 && parts[i + 1]) {
      try {
        return decodeURIComponent(parts[i + 1]);
      } catch {
        return parts[i + 1];
      }
    }
  } catch {
    // not an absolute URL
  }

  const rel = trimmed.match(/^approve\/([^/?#\s]+)/i);
  if (rel?.[1]) {
    try {
      return decodeURIComponent(rel[1]);
    } catch {
      return rel[1];
    }
  }

  const token = trimmed.replace(/^['"]|['"]$/g, "").replace(/\s+/g, "");
  return token.length > 0 ? token : null;
}

export function ConsentLinkHelper() {
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const go = useCallback(() => {
    setError(null);
    const token = extractConsentToken(value);
    if (!token) {
      setError("Please paste your consent link or token.");
      return;
    }
    router.push(`/approve/${token}`);
  }, [router, value]);

  return (
    <div className="mt-8 border-t border-[var(--border-soft)] pt-8">
      <Button
        type="button"
        variant="outline"
        className="w-full border-[var(--border-soft)] text-[var(--text-charcoal)] sm:w-auto"
        onClick={() => {
          setOpen((o) => !o);
          setError(null);
        }}
        aria-expanded={open}
        aria-controls={open ? `${inputId}-panel` : undefined}
      >
        I Have a Consent Link
      </Button>

      {open ? (
        <div id={`${inputId}-panel`} className="mt-5 space-y-3">
          <div className="space-y-2 text-left">
            <Label htmlFor={inputId} className="text-sm text-[var(--text-charcoal)]">
              Paste your link or token
            </Label>
            <Input
              id={inputId}
              name="consentPaste"
              autoComplete="off"
              placeholder="https://…/approve/… or paste token only"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  go();
                }
              }}
              className="border-[var(--border-soft)] bg-white font-mono text-xs sm:text-sm"
            />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="button" variant="forest" className="w-full sm:w-auto" onClick={go}>
            Open consent page
          </Button>
        </div>
      ) : null}
    </div>
  );
}

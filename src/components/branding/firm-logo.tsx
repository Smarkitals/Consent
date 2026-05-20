"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Public path — emails use absolute `{{logoUrl}}` (site + this path). */
export const LOGO_PUBLIC_PATH = "/logo.png";

const FIRM_NAME = "Smarkitals Strategist LLP";

const TAGLINE_DEFAULT = "Secure Digital Engagement System";

export type FirmLogoProps = {
  className?: string;
  /** Max width in pixels (default 180). */
  maxWidth?: number;
  /** Show firm name below the mark (default true). */
  showLabel?: boolean;
  /** Optional line under the firm name (omit with null). */
  tagline?: string | null;
  align?: "center" | "start";
};

/**
 * Brand lockup for landing, login, and sidebar. On image error, shows firm name text only.
 */
export function FirmLogo({
  className,
  maxWidth = 180,
  showLabel = true,
  tagline = TAGLINE_DEFAULT,
  align = "center",
}: FirmLogoProps) {
  const [imageFailed, setImageFailed] = useState(false);

  if (imageFailed) {
    return (
      <div
        className={cn(
          "flex flex-col gap-1",
          align === "center" ? "items-center text-center" : "items-start text-left",
          className
        )}
      >
        <p className="font-serif text-lg font-semibold tracking-tight text-[var(--accent-forest)]">{FIRM_NAME}</p>
        {tagline ? <p className="text-xs font-medium text-[var(--text-slate)]">{tagline}</p> : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col",
        align === "center" ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      <div className="relative mx-auto w-full shrink-0 sm:mx-0" style={{ maxWidth }}>
        <Image
          src={LOGO_PUBLIC_PATH}
          alt={FIRM_NAME}
          width={720}
          height={240}
          sizes={`${maxWidth}px`}
          className="h-auto w-full object-contain"
          onError={() => setImageFailed(true)}
          priority
        />
      </div>
      {showLabel ? (
        <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
          {FIRM_NAME}
        </p>
      ) : null}
      {tagline ? (
        <p
          className={cn(
            "text-xs font-medium text-[var(--text-slate)]",
            showLabel ? "mt-1.5" : "mt-4"
          )}
        >
          {tagline}
        </p>
      ) : null}
    </div>
  );
}

/** Compact row for consent portal header. */
export function FirmLogoNav({
  className,
  tagline = TAGLINE_DEFAULT,
}: {
  className?: string;
  tagline?: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className={cn("flex min-w-0 items-center gap-3 sm:gap-4", className)}>
      {!imageFailed ? (
        <div className="relative h-9 w-[100px] shrink-0 sm:h-10 sm:w-[118px]">
          <Image
            src={LOGO_PUBLIC_PATH}
            alt={FIRM_NAME}
            fill
            sizes="120px"
            className="object-contain object-left"
            onError={() => setImageFailed(true)}
            priority
          />
        </div>
      ) : (
        <span className="font-serif text-sm font-semibold text-[var(--accent-forest)]">{FIRM_NAME}</span>
      )}
      <div className="min-w-0 border-l border-[var(--border-soft)] pl-3 sm:pl-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-forest)]">
          {FIRM_NAME}
        </p>
        <p className="truncate text-xs font-medium text-[var(--text-slate)]">{tagline}</p>
      </div>
    </div>
  );
}

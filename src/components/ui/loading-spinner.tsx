import { cn } from "@/lib/utils";

export type LoadingSpinnerProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Visually hide but keep for screen readers when paired with button text */
  label?: string;
};

const sizeClass = {
  sm: "h-4 w-4 border-2",
  md: "h-5 w-5 border-2",
  lg: "h-6 w-6 border-[3px]",
} as const;

/**
 * Inline loading indicator for buttons and compact UI.
 * Uses `currentColor` so it inherits text color (e.g. ivory on forest buttons).
 */
export function LoadingSpinner({ className, size = "sm", label }: LoadingSpinnerProps) {
  return (
    <span
      role={label ? "status" : undefined}
      aria-label={label}
      className={cn(
        "inline-block shrink-0 animate-spin rounded-full border-solid border-current border-r-transparent",
        sizeClass[size],
        className
      )}
    />
  );
}

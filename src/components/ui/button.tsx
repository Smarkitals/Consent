import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "forest" | "outline";
  size?: "sm" | "md" | "lg";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-forest)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          variant === "primary" &&
            "bg-[var(--text-charcoal)] text-[var(--surface-ivory)] hover:bg-[#2a2a2a]",
          variant === "forest" &&
            "bg-[var(--accent-forest)] text-[var(--surface-ivory)] hover:bg-[#234228] shadow-sm",
          variant === "secondary" &&
            "border border-[var(--border-soft)] bg-white text-[var(--text-charcoal)] hover:bg-[var(--surface-ivory)]",
          variant === "outline" &&
            "border border-[var(--border-soft)] bg-transparent text-[var(--text-charcoal)] hover:bg-white/60",
          variant === "ghost" && "text-[var(--text-charcoal)] hover:bg-white/70",
          variant === "danger" && "bg-red-700 text-white hover:bg-red-600",
          size === "sm" && "h-9 px-3 text-sm",
          size === "md" && "h-10 px-4 text-sm",
          size === "lg" && "h-11 px-6 text-base",
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

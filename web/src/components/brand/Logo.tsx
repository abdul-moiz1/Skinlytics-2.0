import { Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Size of the leaf badge in px (Tailwind h-N w-N units; default 9). */
  size?: "sm" | "md" | "lg";
  /** Show the "Skinlytics" wordmark next to the leaf. Default true. */
  showWordmark?: boolean;
  /** Light variant for use on dark backgrounds (e.g. admin sidebar). */
  variant?: "default" | "light";
  className?: string;
}

const SIZE = {
  sm: { box: "h-7 w-7", icon: "h-3.5 w-3.5", text: "text-base" },
  md: { box: "h-9 w-9", icon: "h-4 w-4", text: "text-xl" },
  lg: { box: "h-11 w-11", icon: "h-5 w-5", text: "text-2xl" },
} as const;

/**
 * Skinlytics brand mark — sage leaf badge + Playfair-serif wordmark.
 * Used in the public navbar, footer, admin sidebar, and (via CSS) in toasts.
 */
export function Logo({
  size = "md",
  showWordmark = true,
  variant = "default",
  className,
}: LogoProps) {
  const sz = SIZE[size];
  const isLight = variant === "light";

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl",
          sz.box,
          isLight
            ? "bg-sage text-forest-dark"
            : "bg-sage/15 text-sage-dark ring-1 ring-sage/30",
        )}
        aria-hidden="true"
      >
        <Leaf className={cn(sz.icon, "fill-current opacity-90")} />
      </span>
      {showWordmark && (
        <span
          className={cn(
            "font-serif font-bold tracking-tight",
            sz.text,
            isLight ? "text-white" : "text-sage-dark",
          )}
        >
          Skinlytics
        </span>
      )}
    </span>
  );
}

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-pill border-transparent px-3 py-1 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-sage text-white",
        secondary: "bg-beige text-foreground",
        destructive: "bg-status-danger text-white",
        success: "bg-status-success text-white",
        warning: "bg-status-warning text-foreground",
        info: "bg-status-info text-white",
        outline: "border border-border text-foreground",
        admin: "bg-forest text-white",
        super: "bg-forest-dark text-white",
        active: "bg-status-success/15 text-status-success",
        banned: "bg-status-danger/15 text-status-danger",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:ring-offset-2 focus:ring-offset-[#0F172A]",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#3B82F6] text-white shadow hover:bg-[#2563EB]",
        secondary:
          "border-transparent bg-[#334155] text-slate-200 hover:bg-[#475569]",
        destructive:
          "border-transparent bg-red-600 text-white shadow hover:bg-red-700",
        outline:
          "border-[#334155] text-slate-300",
        success:
          "border-transparent bg-[#10B981] text-white shadow hover:bg-[#059669]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

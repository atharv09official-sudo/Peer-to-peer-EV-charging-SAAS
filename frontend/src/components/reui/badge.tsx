import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'relative inline-flex shrink-0 items-center justify-center w-fit border border-transparent font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        outline: 'border-border bg-transparent text-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
        info: 'bg-info text-white',
        success: 'bg-success text-white',
        warning: 'bg-warning text-white',
        destructive: 'bg-destructive text-white',
        invert: 'bg-invert text-invert-foreground',
        'primary-light':
          'border-primary/15 bg-primary/10 text-primary dark:border-primary/25 dark:bg-primary/15',
        'warning-light':
          'border-warning/20 bg-warning/10 text-warning-foreground dark:border-warning/30 dark:bg-warning/15 dark:text-warning',
        'success-light':
          'border-success/20 bg-success/10 text-success-foreground dark:border-success/30 dark:bg-success/15 dark:text-success',
        'info-light':
          'border-info/20 bg-info/10 text-info-foreground dark:border-info/30 dark:bg-info/15 dark:text-info',
        'destructive-light':
          'border-destructive/20 bg-destructive/10 text-destructive-foreground dark:border-destructive/30 dark:bg-destructive/15 dark:text-destructive',
        'success-outline':
          'bg-background border-border text-success-foreground dark:text-success',
        'info-outline':
          'bg-background border-border text-info-foreground dark:text-info',
        'warning-outline':
          'bg-background border-border text-warning-foreground dark:text-warning',
      },
      size: {
        xs: 'px-1.5 py-0.5 text-[10px] leading-none h-4 min-w-4 gap-1',
        sm: 'px-1.5 py-0.5 text-[11px] leading-none h-5 min-w-5 gap-1',
        default: 'px-2 py-0.5 text-xs h-5.5 min-w-5 gap-1',
        lg: 'px-2.5 py-0.5 text-xs h-6 min-w-6 gap-1.5',
        xl: 'px-3 py-1 text-sm h-7 min-w-7 gap-1.5',
      },
      radius: {
        default: 'rounded-md',
        full: 'rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      radius: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({
  className,
  variant,
  size,
  radius,
  asChild = false,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot : 'span';
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant, size, radius, className }))}
      {...props}
    />
  );
}

export { Badge, badgeVariants };

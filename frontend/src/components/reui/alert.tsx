import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva(
  'relative w-full text-sm border rounded-lg px-3.5 py-3 grid gap-y-0.5 items-center has-[>svg]:grid-cols-[16px_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-2.5 [&>svg]:size-4 [&>svg]:shrink-0 has-[>[data-slot=alert-title]+[data-slot=alert-description]]:items-start has-[>[data-slot=alert-title]+[data-slot=alert-description]]:[&>svg]:translate-y-0.5',
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground border-border',
        destructive:
          'border-destructive/30 bg-destructive/5 text-foreground [&>svg]:text-destructive',
        info: 'border-info/30 bg-info/5 text-foreground [&>svg]:text-info',
        success:
          'border-success/30 bg-success/5 text-foreground [&>svg]:text-success',
        warning:
          'border-warning/30 bg-warning/5 text-foreground [&>svg]:text-warning',
        invert:
          'border-invert bg-invert text-invert-foreground [&_[data-slot=alert-description]]:text-invert-foreground/75',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Alert({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

function AlertTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('col-start-2 font-medium tracking-tight', className)}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        'col-start-2 text-xs text-muted-foreground leading-relaxed',
        className
      )}
      {...props}
    />
  );
}

function AlertAction({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="alert-action"
      className={cn('col-start-3 row-start-1 flex gap-1.5 self-center', className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, AlertAction };

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const frameVariants = cva(
  'relative flex flex-col rounded-xl bg-muted/50 p-1.5 gap-1.5',
  {
    variants: {
      variant: {
        default: 'border border-border bg-clip-padding',
        inverse: 'border border-border bg-background bg-clip-padding',
        ghost: 'border-0 bg-transparent p-0',
      },
      spacing: {
        sm: 'p-1 gap-1',
        default: 'p-1.5 gap-1.5',
        lg: 'p-2 gap-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      spacing: 'default',
    },
  }
);

function Frame({
  className,
  variant,
  spacing,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof frameVariants>) {
  return (
    <div
      data-slot="frame"
      className={cn(frameVariants({ variant, spacing }), className)}
      {...props}
    />
  );
}

function FramePanel({
  className,
  fit,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { fit?: boolean }) {
  return (
    <div
      data-slot="frame-panel"
      className={cn(
        'relative overflow-hidden rounded-[calc(var(--radius)+2px)] border border-border bg-card text-card-foreground shadow-xs px-5 py-4',
        !fit && 'grow',
        className
      )}
      {...props}
    />
  );
}

function FrameHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <header
      data-slot="frame-panel-header"
      className={cn('flex flex-col gap-0.5 px-3.5 py-2.5', className)}
      {...props}
    />
  );
}

function FrameTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="frame-panel-title"
      className={cn('text-sm font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

function FrameDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="frame-panel-description"
      className={cn('text-xs text-muted-foreground', className)}
      {...props}
    />
  );
}

function FrameFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <footer
      data-slot="frame-panel-footer"
      className={cn('flex items-center justify-between gap-2 px-3.5 py-2 text-xs text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Frame,
  FramePanel,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FrameFooter,
  frameVariants,
};

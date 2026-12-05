import * as React from 'react';
import { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';

type TimelineContextValue = {
  activeStep: number;
};

const TimelineContext = createContext<TimelineContextValue>({ activeStep: 1 });

interface TimelineProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  defaultValue?: number;
}

function Timeline({
  value,
  defaultValue = 1,
  className,
  children,
  ...props
}: TimelineProps) {
  const activeStep = value ?? defaultValue;
  return (
    <TimelineContext.Provider value={{ activeStep }}>
      <div
        data-slot="timeline"
        className={cn('flex flex-col', className)}
        {...props}
      >
        {children}
      </div>
    </TimelineContext.Provider>
  );
}

function TimelineItem({
  step,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { step: number }) {
  const { activeStep } = useContext(TimelineContext);
  const completed = step <= activeStep;

  return (
    <div
      data-slot="timeline-item"
      data-completed={completed ? 'true' : undefined}
      className={cn(
        'group/timeline-item relative flex flex-col gap-0.5 pl-7 pb-6 last:pb-0',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function TimelineSeparator({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      data-slot="timeline-separator"
      className={cn(
        'absolute left-[7px] top-5 bottom-0 w-px bg-border group-last/timeline-item:hidden group-data-[completed=true]/timeline-item:bg-primary/40',
        className
      )}
      {...props}
    />
  );
}

function TimelineIndicator({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      data-slot="timeline-indicator"
      className={cn(
        'absolute left-0 top-1 flex size-4 items-center justify-center rounded-full border-2 border-border bg-background group-data-[completed=true]/timeline-item:border-primary group-data-[completed=true]/timeline-item:bg-primary/10',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function TimelineHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="timeline-header"
      className={cn('flex items-center justify-between gap-2', className)}
      {...props}
    />
  );
}

function TimelineTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h4
      data-slot="timeline-title"
      className={cn('text-sm font-medium text-foreground', className)}
      {...props}
    />
  );
}

function TimelineDate({
  className,
  ...props
}: React.TimeHTMLAttributes<HTMLTimeElement>) {
  return (
    <time
      data-slot="timeline-date"
      className={cn('text-xs text-muted-foreground tabular-nums', className)}
      {...props}
    />
  );
}

function TimelineContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="timeline-content"
      className={cn('text-xs text-muted-foreground leading-relaxed', className)}
      {...props}
    />
  );
}

export {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineIndicator,
  TimelineHeader,
  TimelineTitle,
  TimelineDate,
  TimelineContent,
};

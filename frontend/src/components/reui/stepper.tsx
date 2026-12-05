import * as React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';
import { cn } from '@/lib/utils';

type StepperOrientation = 'horizontal' | 'vertical';
type StepState = 'active' | 'completed' | 'inactive';

interface StepperContextValue {
  activeStep: number;
  setActiveStep: (step: number) => void;
  orientation: StepperOrientation;
}

interface StepItemContextValue {
  step: number;
  state: StepState;
  isDisabled: boolean;
}

const StepperContext = createContext<StepperContextValue | undefined>(undefined);
const StepItemContext = createContext<StepItemContextValue | undefined>(undefined);

function useStepper() {
  const ctx = useContext(StepperContext);
  if (!ctx) throw new Error('useStepper must be used within a Stepper');
  return ctx;
}

function useStepItem() {
  const ctx = useContext(StepItemContext);
  if (!ctx) throw new Error('useStepItem must be used within a StepperItem');
  return ctx;
}

interface StepperProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: number;
  value?: number;
  onValueChange?: (value: number) => void;
  orientation?: StepperOrientation;
}

function Stepper({
  defaultValue = 1,
  value,
  onValueChange,
  orientation = 'horizontal',
  className,
  children,
  ...props
}: StepperProps) {
  const [internalStep, setInternalStep] = useState(defaultValue);
  const currentStep = value ?? internalStep;

  const setActiveStep = useCallback(
    (step: number) => {
      if (value === undefined) setInternalStep(step);
      onValueChange?.(step);
    },
    [value, onValueChange]
  );

  return (
    <StepperContext.Provider
      value={{ activeStep: currentStep, setActiveStep, orientation }}
    >
      <div
        role="tablist"
        aria-orientation={orientation}
        data-slot="stepper"
        data-orientation={orientation}
        className={cn('w-full', className)}
        {...props}
      >
        {children}
      </div>
    </StepperContext.Provider>
  );
}

function StepperNav({
  children,
  className,
}: React.HTMLAttributes<HTMLElement>) {
  const { orientation } = useStepper();
  return (
    <nav
      data-slot="stepper-nav"
      data-orientation={orientation}
      className={cn(
        'flex w-full items-center',
        orientation === 'vertical' ? 'flex-col items-start gap-2' : 'flex-row',
        className
      )}
    >
      {children}
    </nav>
  );
}

interface StepperItemProps extends React.HTMLAttributes<HTMLDivElement> {
  step: number;
  completed?: boolean;
  disabled?: boolean;
}

function StepperItem({
  step,
  completed = false,
  disabled = false,
  className,
  children,
  ...props
}: StepperItemProps) {
  const { activeStep } = useStepper();
  const state: StepState =
    completed || step < activeStep
      ? 'completed'
      : activeStep === step
      ? 'active'
      : 'inactive';

  return (
    <StepItemContext.Provider value={{ step, state, isDisabled: disabled }}>
      <div
        data-slot="stepper-item"
        data-state={state}
        className={cn('group/step flex items-center flex-1 last:flex-none', className)}
        {...props}
      >
        {children}
      </div>
    </StepItemContext.Provider>
  );
}

function StepperTrigger({
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { setActiveStep } = useStepper();
  const { step, state, isDisabled } = useStepItem();

  return (
    <button
      type="button"
      data-slot="stepper-trigger"
      data-state={state}
      disabled={isDisabled}
      onClick={() => setActiveStep(step)}
      className={cn(
        'inline-flex items-center gap-2 text-left outline-none disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function StepperIndicator({
  children,
  className,
}: React.HTMLAttributes<HTMLDivElement>) {
  const { state } = useStepItem();
  return (
    <div
      data-slot="stepper-indicator"
      data-state={state}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
        state === 'completed' || state === 'active'
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground border border-border',
        className
      )}
    >
      {children}
    </div>
  );
}

function StepperSeparator({ className }: React.HTMLAttributes<HTMLDivElement>) {
  const { state } = useStepItem();
  return (
    <div
      data-slot="stepper-separator"
      data-state={state}
      className={cn(
        'mx-2 h-0.5 flex-1 rounded-full transition-colors',
        state === 'completed' ? 'bg-primary' : 'bg-border',
        className
      )}
    />
  );
}

function StepperTitle({
  children,
  className,
}: React.HTMLAttributes<HTMLHeadingElement>) {
  const { state } = useStepItem();
  return (
    <h3
      data-slot="stepper-title"
      className={cn(
        'text-xs font-medium leading-none',
        state === 'inactive' ? 'text-muted-foreground' : 'text-foreground',
        className
      )}
    >
      {children}
    </h3>
  );
}

function StepperPanel({
  children,
  className,
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="stepper-panel" className={cn('w-full', className)}>
      {children}
    </div>
  );
}

function StepperContent({
  value,
  children,
  className,
}: React.HTMLAttributes<HTMLDivElement> & { value: number }) {
  const { activeStep } = useStepper();
  if (activeStep !== value) return null;
  return (
    <div data-slot="stepper-content" className={cn('w-full', className)}>
      {children}
    </div>
  );
}

export {
  Stepper,
  StepperNav,
  StepperItem,
  StepperTrigger,
  StepperIndicator,
  StepperSeparator,
  StepperTitle,
  StepperPanel,
  StepperContent,
};

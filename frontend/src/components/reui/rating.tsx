import * as React from 'react';
import { useState } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const ratingVariants = cva('flex items-center', {
  variants: {
    size: {
      sm: 'gap-1.5',
      default: 'gap-2',
      lg: 'gap-2.5',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

const starVariants = cva('', {
  variants: {
    size: {
      sm: 'w-3.5 h-3.5',
      default: 'w-4 h-4',
      lg: 'w-5 h-5',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export interface RatingProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof ratingVariants> {
  rating: number;
  maxRating?: number;
  showValue?: boolean;
  editable?: boolean;
  onRatingChange?: (rating: number) => void;
}

function Rating({
  rating,
  maxRating = 5,
  size,
  className,
  showValue = false,
  editable = false,
  onRatingChange,
  ...props
}: RatingProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const displayRating =
    editable && hoveredRating !== null ? hoveredRating : rating;

  return (
    <div
      data-slot="rating"
      className={cn(ratingVariants({ size }), className)}
      {...props}
    >
      <div className="flex items-center gap-0.5">
        {Array.from({ length: maxRating }, (_, idx) => {
          const i = idx + 1;
          const filled = displayRating >= i;
          const partiallyFilled = displayRating > i - 1 && displayRating < i;
          const fillPercentage = partiallyFilled
            ? (displayRating - (i - 1)) * 100
            : 0;

          return (
            <button
              key={i}
              type="button"
              disabled={!editable}
              onClick={() => editable && onRatingChange?.(i)}
              onMouseEnter={() => editable && setHoveredRating(i)}
              onMouseLeave={() => editable && setHoveredRating(null)}
              className={cn(
                'relative focus:outline-none',
                editable ? 'cursor-pointer' : 'cursor-default'
              )}
              aria-label={`Rate ${i} of ${maxRating}`}
            >
              <Star
                className={cn(
                  starVariants({ size }),
                  'text-muted-foreground/25'
                )}
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: filled ? '100%' : `${fillPercentage}%` }}
              >
                <Star
                  className={cn(
                    starVariants({ size }),
                    'fill-amber-400 text-amber-400'
                  )}
                />
              </div>
            </button>
          );
        })}
      </div>
      {showValue && (
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {displayRating.toFixed(1)}
        </span>
      )}
    </div>
  );
}

export { Rating };

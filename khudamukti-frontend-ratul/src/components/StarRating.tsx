'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function StarRating({
  value,
  onChange,
  size = 'md',
}: {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';
  const interactive = typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!interactive) {
          return (
            <Star
              key={star}
              className={cn(
                iconSize,
                filled ? 'fill-amberx-500 text-amberx-500' : 'fill-transparent text-cream-300',
              )}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="rounded-full p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amberx-400/50"
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          >
            <Star
              className={cn(
                iconSize,
                filled ? 'fill-amberx-500 text-amberx-500' : 'fill-transparent text-cream-300 hover:text-amberx-400',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

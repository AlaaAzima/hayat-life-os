import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressBarProps {
  readonly value: number;
  readonly label?: string;
  readonly className?: string;
  readonly tone?: 'primary' | 'sage' | 'rose';
}

export function ProgressBar({
  value,
  label,
  className,
  tone = 'sage',
}: ProgressBarProps): React.JSX.Element {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fillClass = tone === 'primary' ? 'bg-primary' : tone === 'rose' ? 'bg-rose' : 'bg-success';

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-secondary', className)}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-300 ease-out', fillClass)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

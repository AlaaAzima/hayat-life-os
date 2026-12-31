import * as React from 'react';
import { cn } from '@/lib/utils';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly variant?: 'default' | 'destructive';
}

export function Alert({ className, variant = 'default', ...props }: AlertProps): React.JSX.Element {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-xl border px-4 py-3.5 text-sm leading-relaxed transition-colors',
        variant === 'destructive'
          ? 'border-destructive/35 bg-destructive/8 text-foreground'
          : 'border-border bg-surface-subtle text-foreground',
        className,
      )}
      {...props}
    />
  );
}

import * as React from 'react';

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly action?: React.ReactNode;
  readonly illustrationSrc?: string;
}

export function EmptyState({
  title,
  description,
  action,
  illustrationSrc,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border bg-surface-subtle/70 p-7 sm:flex-row sm:items-center">
      {illustrationSrc ? (
        <img
          src={illustrationSrc}
          alt=""
          className="h-20 w-20 shrink-0 rounded-lg border border-border object-cover opacity-90"
        />
      ) : null}
      <div className="flex flex-1 flex-col items-start gap-2.5">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
    </div>
  );
}

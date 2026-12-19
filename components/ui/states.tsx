import * as React from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]',
        className
      )}
    />
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.45)] px-6 py-12 text-center',
        className
      )}
    >
      <h3 className="text-lg font-semibold text-[var(--color-dark)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-secondary)]">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  action?: React.ReactNode;
}

export function ErrorState({
  title = 'Something interrupted this view',
  message,
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-[var(--radius-lg)] border border-[rgba(148,52,48,0.24)] bg-[var(--color-risk-bg)] p-6 sm:p-8"
    >
      <p className="text-xs font-medium text-[var(--color-risk)]">
        Unable to load view
      </p>
      <h2 className="mt-1 text-xl font-semibold text-[var(--color-dark)]">
        {title}
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--color-ink-secondary)]">
        {message}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: 'glass' | 'soft' | 'neu';
}

export function GlassCard({
  className,
  tone = 'glass',
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] p-6',
        tone === 'glass' && 'glass-panel',
        tone === 'soft' && 'surface-soft',
        tone === 'neu' && 'surface-neu',
        className
      )}
      {...props}
    />
  );
}

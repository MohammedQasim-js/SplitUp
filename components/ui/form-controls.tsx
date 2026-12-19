import * as React from 'react';
import { cn } from '@/lib/utils';

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  helperText,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[var(--color-dark)]"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-[var(--color-risk)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--color-ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}

export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.82)] px-3.5 text-sm text-[var(--color-dark)] placeholder:text-[var(--color-ink-muted)] transition-colors focus:border-[var(--color-primary)] focus:bg-white focus:outline-none',
      className
    )}
    {...props}
  />
));
TextInput.displayName = 'TextInput';

export const SelectInput = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[rgba(255,255,255,0.82)] px-3 text-sm text-[var(--color-dark)] transition-colors focus:border-[var(--color-primary)] focus:bg-white focus:outline-none',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
SelectInput.displayName = 'SelectInput';

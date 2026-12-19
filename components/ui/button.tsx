import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-[var(--radius-md)] text-sm font-medium transition-all duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--color-dark)] text-[#f2f7f5] hover:bg-[#1a4c45] shadow-[var(--shadow-soft)] active:translate-y-[1px]',
        accent:
          'bg-[var(--color-primary)] text-white hover:bg-[var(--color-accent-hover)] shadow-[var(--shadow-soft)] active:translate-y-[1px]',
        secondary:
          'bg-[rgba(255,255,255,0.72)] text-[var(--color-dark)] border border-[var(--color-border-strong)] hover:bg-white hover:border-[var(--color-primary)]',
        ghost:
          'text-[var(--color-ink-secondary)] hover:bg-[rgba(18,59,54,0.06)] hover:text-[var(--color-dark)]',
      },
      size: {
        sm: 'h-9 px-3.5 text-xs',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-[15px]',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';

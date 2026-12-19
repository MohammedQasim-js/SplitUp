'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: DialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="splitup-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
      className={cn(
        'm-auto w-[min(92vw,32rem)] rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[#f4f9f7] p-0 text-[var(--color-ink)] shadow-[0_24px_60px_-20px_rgba(18,59,54,0.28)] backdrop:bg-[rgba(18,59,54,0.38)] backdrop:backdrop-blur-sm',
        className
      )}
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="splitup-dialog-title"
              className="text-xl font-semibold text-[var(--color-dark)]"
            >
              {title}
            </h2>
            {description && (
              <p className="text-sm text-[var(--color-ink-secondary)]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-ink-secondary)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-dark)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </dialog>
  );
}

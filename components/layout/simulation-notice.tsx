'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function SimulationNotice() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="border-b border-[var(--color-border)] bg-[#d9e7e1]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-4 py-1.5 text-[10px] sm:px-6 lg:px-8 sm:py-2 sm:text-xs text-[var(--color-ink-secondary)]">
          <p className="font-mono tracking-[0.03em] text-[var(--color-dark)]">
            SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-[11px] sm:text-xs underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:text-[var(--color-dark)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Read notice
          </button>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Educational simulation notice"
        description="SplitUp teaches financial concepts safely through fictional scenarios."
      >
        <div className="space-y-4 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          <p>
            Every character, salary, bill, interest rate, late fee, and inflation figure in
            SplitUp is fictional and displayed with transparent example assumptions.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>No real money, bank connections, UPI, or payment gateways.</li>
            <li>No bank credentials, OTPs, PINs, or card details are ever requested.</li>
            <li>No personalized financial, tax, or investment advice is offered.</li>
            <li>All numerical outcomes are computed deterministically, never by AI.</li>
          </ul>
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Link
              href="/disclaimer"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-[var(--color-dark)] underline underline-offset-4"
            >
              Full disclaimer
            </Link>
            <Button variant="primary" size="sm" onClick={() => setOpen(false)}>
              Understood
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

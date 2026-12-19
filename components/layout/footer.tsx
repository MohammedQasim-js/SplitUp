import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--color-border)] bg-[#dae8e2]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <Link
              href="/"
              className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--color-dark)]"
            >
              SplitUp
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              Break down money choices. Build better habits. A fictional,
              education-only story simulator with transparent assumptions.
            </p>
            <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--color-ink-muted)]">
              SIMULATION — FICTIONAL EXAMPLES — NO REAL MONEY
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-[var(--color-dark)]">Explore</p>
            <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
              <li>
                <Link href="/stories" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  Explore Stories
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  Learning Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-[var(--color-dark)]">Information</p>
            <ul className="space-y-2 text-sm text-[var(--color-ink-secondary)]">
              <li>
                <Link href="/about" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  About SplitUp
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  Simulation Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--color-dark)] hover:underline underline-offset-4">
                  Privacy Information
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-[var(--color-border)] pt-6 flex flex-col gap-2 text-xs text-[var(--color-ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SplitUp · HACKDAY 2.0 · FIN02</p>
          <p>Educational simulator only. Not personalized financial advice.</p>
        </div>
      </div>
    </footer>
  );
}

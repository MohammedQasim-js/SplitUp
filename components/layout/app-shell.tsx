import { ToastProvider } from '@/components/ui/toast';
import { MotionProvider } from '@/components/animations/page-transition';
import { Navbar } from '@/components/navigation/navbar';
import { SimulationNotice } from '@/components/layout/simulation-notice';
import { Footer } from '@/components/layout/footer';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <ToastProvider>
        <div className="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-ink)]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-sm)] focus:bg-[var(--color-dark)] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
          >
            Skip to main content
          </a>
          <Navbar />
          <SimulationNotice />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </div>
      </ToastProvider>
    </MotionProvider>
  );
}

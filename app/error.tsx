'use client';

import { ErrorState } from '@/components/ui/states';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <ErrorState
        title="We could not render this page"
        message="An unexpected interruption occurred while loading this educational scenario. You can try again safely — no real money or personal records are involved."
        action={
          <Button variant="primary" size="md" onClick={reset}>
            Try again
          </Button>
        }
      />
    </div>
  );
}

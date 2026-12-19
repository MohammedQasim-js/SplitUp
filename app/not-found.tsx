import Link from 'next/link';
import { EmptyState } from '@/components/ui/states';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        title="Page not found"
        description="That story or route does not exist. Head back to the catalogue to explore the four fictional SplitUp scenarios."
        action={
          <Link
            href="/stories"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            Explore stories
          </Link>
        }
      />
    </div>
  );
}

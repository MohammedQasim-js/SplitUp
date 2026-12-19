import { Skeleton } from '@/components/ui/states';

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-3/4 max-w-lg" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-[var(--radius-lg)]" />
        <Skeleton className="h-72 w-full rounded-[var(--radius-lg)]" />
      </div>
    </div>
  );
}
